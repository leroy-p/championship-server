import { Args, Mutation, Query, Resolver } from '@nestjs/graphql'
import type {
  User,
  UserCreateInput,
  UserDeleteInput,
  UserFindOneInput,
  UserUpdateInput,
  UserWithGames,
} from '../../graphql/schema'
import { UserService } from './service'

@Resolver('User')
export class UserResolver {
  constructor(private readonly service: UserService) {}

  @Query('userGetRanking')
  userGetRanking(): Promise<UserWithGames[]> {
    return this.service.getRanking()
  }

  @Query('userFindOne')
  userFindOne(@Args('input') input: UserFindOneInput): Promise<UserWithGames> {
    return this.service.findOne(input)
  }

  @Mutation('userCreateOne')
  userCreateOne(@Args('input') input: UserCreateInput): Promise<boolean> {
    return this.service.createOne(input)
  }

  @Mutation('userCreateMany')
  userCreateMany(@Args('input') input: UserCreateInput[]): Promise<boolean> {
    return this.service.createMany(input)
  }

  @Mutation('userUpdateOne')
  userUpdateOne(@Args('input') input: UserUpdateInput): Promise<boolean> {
    return this.service.updateOne(input)
  }

  @Mutation('userDeleteOne')
  userDeleteOne(@Args('input') input: UserDeleteInput): Promise<boolean> {
    return this.service.deleteOne(input)
  }
}
