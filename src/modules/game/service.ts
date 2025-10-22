import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { shuffleArray } from 'src/utils/array'
import { Repository } from 'typeorm'
import { GameCompleteInput } from '../../graphql/schema'
import { User } from '../user/entity'
import { Game } from './entity'

@Injectable()
export class GameService {
  constructor(
    @InjectRepository(Game)
    private repo: Repository<Game>,

    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  async findMany(): Promise<Game[]> {
    const query = this.repo
      .createQueryBuilder('game')
      .leftJoinAndSelect('game.user1', 'user1')
      .leftJoinAndSelect('game.user2', 'user2')
      .orderBy('game.index', 'ASC')
      .addOrderBy('game.id', 'ASC')

    return await query.getMany()
  }

  async createManyFromUsers(): Promise<boolean> {
    // Fetch all users
    const users = await this.userRepo.find()
    if (users.length < 2) throw new Error('Not enough users to create games')

    // Randomize player order for initial draw
    const shuffled = shuffleArray(users)

    // If odd number of players, add a "bye" placeholder
    const hasBye = shuffled.length % 2 !== 0
    if (hasBye) shuffled.push(null as any)

    const n = shuffled.length
    const rounds = n - 1
    const half = n / 2

    const games: Partial<Game>[] = []

    // Circle method algorithm for round-robin pairing
    for (let round = 0; round < rounds; round++) {
      for (let i = 0; i < half; i++) {
        const player1 = shuffled[i]
        const player2 = shuffled[n - 1 - i]

        // Skip matches involving the "bye" player
        if (player1 && player2) {
          games.push({
            index: round + 1,
            user1: { id: round % 2 === 0 ? player1.id : player2.id } as User,
            user2: { id: round % 2 === 0 ? player2.id : player1.id } as User,
          })
        }
      }

      // Rotate players except the first (circle method)
      const fixed = shuffled[0]
      const rotated = [fixed, ...shuffled.slice(1).slice(-1), ...shuffled.slice(1, -1)]
      shuffled.splice(0, n, ...rotated)
    }

    // Single batch insert into the database
    await this.repo.save(games)

    return true
  }

  async completeOne(input: GameCompleteInput): Promise<boolean> {
    const { id, scoreSet1User1, scoreSet1User2, scoreSet2User1, scoreSet2User2, scoreSet3User1, scoreSet3User2 } = input

    // -------------------------
    // Validate set scores
    // -------------------------
    if (scoreSet1User1 === scoreSet1User2) throw new Error('Invalid score for set 1')
    if (scoreSet2User1 === scoreSet2User2) throw new Error('Invalid score for set 2')

    let setScore1 = 0
    let setScore2 = 0

    if (scoreSet1User1 > scoreSet1User2) setScore1 += 1
    else setScore2 += 1

    if (scoreSet2User1 > scoreSet2User2) setScore1 += 1
    else setScore2 += 1

    if (setScore1 !== setScore2 && (scoreSet3User1 !== undefined || scoreSet3User2 !== undefined)) {
      throw new Error('Not needed score for set 3')
    }

    if (setScore1 === setScore2 && (scoreSet3User1 === undefined || scoreSet3User2 === undefined)) {
      throw new Error('Missing score for set 3')
    }

    if (setScore1 === setScore2 && scoreSet3User1 === scoreSet3User2) {
      throw new Error('Invalid score for set 3')
    }

    if (setScore1 === setScore2 && scoreSet3User1! > scoreSet3User2!) setScore1 += 1
    else if (setScore1 === setScore2) setScore2 += 1

    const wonPointsScore1 = scoreSet1User1 + scoreSet2User1 + (scoreSet3User1 || 0)
    const wonPointsScore2 = scoreSet1User2 + scoreSet2User2 + (scoreSet3User2 || 0)
    const winner = setScore1 > setScore2 ? 1 : 2

    // -------------------------
    // Fetch game with users
    // -------------------------
    const game = await this.repo.findOneOrFail({
      where: { id },
      relations: ['user1', 'user2'],
    })

    // Update game results
    await this.repo.update(id, { ...input, winner })

    // -------------------------
    // Update players stats
    // -------------------------
    const updates = [
      {
        userId: game.user1Id,
        isWinner: winner === 1,
        setScore: setScore1,
        oppSetScore: setScore2,
        wonPoints: wonPointsScore1,
        lostPoints: wonPointsScore2,
      },
      {
        userId: game.user2Id,
        isWinner: winner === 2,
        setScore: setScore2,
        oppSetScore: setScore1,
        wonPoints: wonPointsScore2,
        lostPoints: wonPointsScore1,
      },
    ]

    for (const u of updates) {
      const updateData: any = {
        playedCount: () => '"playedCount" + 1',
        wonSetsCount: () => `"wonSetsCount" + ${u.setScore}`,
        lostSetsCount: () => `"lostSetsCount" + ${u.oppSetScore}`,
        wonPointsCount: () => `"wonPointsCount" + ${u.wonPoints}`,
        lostPointsCount: () => `"lostPointsCount" + ${u.lostPoints}`,
      }

      if (u.isWinner) {
        updateData.points = () => '"points" + 1'
        updateData.winsCount = () => '"winsCount" + 1'
      } else {
        updateData.lossesCount = () => '"lossesCount" + 1'
      }

      await this.userRepo.update({ id: u.userId }, updateData)
    }

    // -------------------------
    // Recalculate ranks for all users (batch update)
    // -------------------------
    // récupère tous les users (tu peux limiter les fields si besoin)
    const users = await this.userRepo.find()

    // calcule les clés de tri et trie en JS
    users.sort((a, b) => {
      // 1) points desc
      if (b.points !== a.points) return b.points - a.points

      // 2) set diff desc
      const aSetDiff = (a.wonSetsCount ?? 0) - (a.lostSetsCount ?? 0)
      const bSetDiff = (b.wonSetsCount ?? 0) - (b.lostSetsCount ?? 0)
      if (bSetDiff !== aSetDiff) return bSetDiff - aSetDiff

      // 3) points diff desc
      const aPointDiff = (a.wonPointsCount ?? 0) - (a.lostPointsCount ?? 0)
      const bPointDiff = (b.wonPointsCount ?? 0) - (b.lostPointsCount ?? 0)
      return bPointDiff - aPointDiff
    })

    // attribution des ranks (competition ranking)
    let prevMetrics: [number, number, number] | null = null
    let userRanks: Record<number, number> = {}
    for (let i = 0; i < users.length; i++) {
      const u = users[i]
      const metrics: [number, number, number] = [
        u.points ?? 0,
        (u.wonSetsCount ?? 0) - (u.lostSetsCount ?? 0),
        (u.wonPointsCount ?? 0) - (u.lostPointsCount ?? 0),
      ]

      if (
        prevMetrics &&
        metrics[0] === prevMetrics[0] &&
        metrics[1] === prevMetrics[1] &&
        metrics[2] === prevMetrics[2]
      ) {
        // tie -> same rank as previous (do nothing to rank value)
        // previous rank is userRanks[users[i-1].id]
        userRanks[u.id] = userRanks[users[i - 1].id]
      } else {
        // new rank = current position (1-based)
        userRanks[u.id] = i + 1
      }

      prevMetrics = metrics
    }

    // if no users, nothing to do
    if (Object.keys(userRanks).length === 0) return

    // build CASE expression and batch update
    const cases = Object.entries(userRanks)
      .map(([id, rank]) => `WHEN id = ${id} THEN ${rank}`)
      .join(' ')

    await this.userRepo
      .createQueryBuilder()
      .update(User)
      .set({
        rank: () => `(CASE ${cases} ELSE "rank" END)`,
      })
      .where('id IN (:...ids)', { ids: Object.keys(userRanks).map(Number) })
      .execute()

    return true
  }
}
