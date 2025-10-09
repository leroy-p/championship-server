import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { shuffleArray } from 'src/utils/array'
import { Repository } from 'typeorm'
import { GameCompleteInput, GameCreateInput, GameFindManyByUserInput, GameFindManyInput } from '../../graphql/schema'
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

  async findMany(input: GameFindManyInput): Promise<Game[]> {
    const query = this.repo
      .createQueryBuilder('game')
      .leftJoinAndSelect('game.user1', 'user1')
      .leftJoinAndSelect('game.user2', 'user2')
      .orderBy('game.index', 'ASC')
      .addOrderBy('game.id', 'ASC')

    if (input.index !== undefined) {
      query.where('game.index = :index', { index: input.index })
    }

    return await query.getMany()
  }

  async findManyByUser(input: GameFindManyByUserInput): Promise<Game[]> {
    const { userId } = input

    return await this.repo
      .createQueryBuilder('game')
      .leftJoinAndSelect('game.user1', 'user1')
      .leftJoinAndSelect('game.user2', 'user2')
      .where('user1.id = :userId OR user2.id = :userId', { userId })
      .orderBy('game.index', 'ASC')
      .addOrderBy('game.id', 'ASC')
      .getMany()
  }

  async createOne(input: GameCreateInput): Promise<boolean> {
    const { index, user1Id, user2Id } = input

    const game = this.repo.create({
      index,
      user1: { id: user1Id } as User,
      user2: { id: user2Id } as User,
    })

    await this.repo.save(game)

    return true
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
            user1: { id: player1.id } as User,
            user2: { id: player2.id } as User,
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
    const users = await this.userRepo.find({
      order: {
        points: 'DESC',
        wonSetsCount: 'DESC',
        wonPointsCount: 'DESC',
      },
    })

    let currentRank = 1
    let skip = 0
    let lastUser: User | null = null
    const userRanks: Record<number, number> = {}

    for (const [index, user] of users.entries()) {
      if (
        lastUser &&
        user.points === lastUser.points &&
        user.wonSetsCount === lastUser.wonSetsCount &&
        user.wonPointsCount === lastUser.wonPointsCount
      ) {
        skip++
      } else {
        currentRank = index + 1
        currentRank += skip
        skip = 0
      }

      userRanks[user.id] = currentRank
      lastUser = user
    }

    // Single batch SQL update for ranks
    await this.userRepo
      .createQueryBuilder()
      .update(User)
      .set({
        rank: () => {
          const cases = Object.entries(userRanks)
            .map(([id, rank]) => `WHEN id = ${id} THEN ${rank}`)
            .join(' ')
          return `(CASE ${cases} END)`
        },
      })
      .execute()

    return true
  }
}
