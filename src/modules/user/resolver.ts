import { Args, Mutation, Query, Resolver } from '@nestjs/graphql'
import type { User, UserCreateInput, UserDeleteInput, UserFindOneInput, UserUpdateInput } from '../../graphql/schema'
import { UserService } from './service'

@Resolver('User')
export class UserResolver {
  constructor(private readonly service: UserService) {}

  @Query('userFindMany')
  userFindMany(): Promise<User[]> {
    return this.service.findMany()
  }

  @Query('userFindOne')
  userFindOne(@Args('input') input: UserFindOneInput): Promise<User> {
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
