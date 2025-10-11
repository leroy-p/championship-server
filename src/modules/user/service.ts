import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import {
  UserCreateInput,
  UserDeleteInput,
  UserFindOneInput,
  UserUpdateInput,
  UserWithGames,
} from '../../graphql/schema'
import { Game } from '../game/entity'
import { User } from './entity'

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private repo: Repository<User>,
    @InjectRepository(Game)
    private gameRepo: Repository<Game>,
  ) {}

  async getRanking(): Promise<UserWithGames[]> {
    const users = await this.repo.find({
      order: {
        rank: 'ASC',
      },
    })

    const games = await this.gameRepo.find({
      relations: ['user1', 'user2'],
    })

    return users.map((user) => ({
      ...user,
      games: games.filter((g) => g.user1.id === user.id || g.user2.id === user.id).sort((a, b) => a.index - b.index),
    }))
  }

  async findOne(input: UserFindOneInput): Promise<UserWithGames> {
    const user = await this.repo.findOneByOrFail({ id: input.id })

    const games = await this.gameRepo.find({
      relations: ['user1', 'user2'],
    })

    return {
      ...user,
      games: games.filter((g) => g.user1.id === user.id || g.user2.id === user.id).sort((a, b) => a.index - b.index),
    }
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
