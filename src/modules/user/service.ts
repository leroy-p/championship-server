import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { UserCreateInput, UserDeleteInput, UserFindOneInput, UserUpdateInput } from '../../graphql/schema'
import { User } from './entity'

interface UserRanking extends User {
  rank: number
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private repo: Repository<User>,
  ) {}

  async findMany(): Promise<UserRanking[]> {
    const users = await this.repo.find({
      order: {
        points: 'DESC',
        wonSetsCount: 'DESC',
        wonPointsCount: 'DESC',
      },
    })

    const ranking: UserRanking[] = []
    let currentRank = 1

    for (let i = 0; i < users.length; i++) {
      const user = users[i]
      if (
        i > 0 &&
        user.points === users[i - 1].points &&
        user.wonSetsCount === users[i - 1].wonSetsCount &&
        user.wonPointsCount === users[i - 1].wonPointsCount
      ) {
        // same rank as previous if all three criteria are equal
        ranking.push({ ...user, rank: ranking[i - 1].rank })
      } else {
        ranking.push({ ...user, rank: currentRank })
      }
      currentRank += 1
    }

    return ranking
  }

  findOne(input: UserFindOneInput): Promise<User> {
    return this.repo.findOneBy({ id: input.id })
  }

  async createOne(input: UserCreateInput): Promise<boolean> {
    const user = this.repo.create({
      ...input,
      rank: 1,
      points: 0,
      winsCount: 0,
      lossesCount: 0,
      wonSetsCount: 0,
      lostSetsCount: 0,
      wonPointsCount: 0,
      lostPointsCount: 0,
    })

    await this.repo.save(user)

    return true
  }

  async createMany(input: UserCreateInput[]): Promise<boolean> {
    const users = input.map((u) =>
      this.repo.create({
        ...u,
        rank: 1,
        points: 0,
        playedCount: 0,
        winsCount: 0,
        lossesCount: 0,
        wonSetsCount: 0,
        lostSetsCount: 0,
        wonPointsCount: 0,
        lostPointsCount: 0,
      }),
    )

    await this.repo.save(users)

    return true
  }

  async updateOne(input: UserUpdateInput): Promise<boolean> {
    await this.repo.update(input.id, input)

    return true
  }

  async deleteOne(input: UserDeleteInput): Promise<boolean> {
    await this.repo.delete(input.id)

    return true
  }
}
