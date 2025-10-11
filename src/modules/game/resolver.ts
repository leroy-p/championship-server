import { Args, Mutation, Query, Resolver } from '@nestjs/graphql'
import type { Game, GameCompleteInput } from '../../graphql/schema'
import { GameService } from './service'

@Resolver('Game')
export class GameResolver {
  constructor(private readonly service: GameService) {}

  @Query('gameFindMany')
  gameFindMany(): Promise<Game[]> {
    return this.service.findMany()
  }

  @Mutation('gameCreateManyFromUsers')
  gameCreateManyFromUsers(): Promise<boolean> {
    return this.service.createManyFromUsers()
  }

  @Mutation('gameCompleteOne')
  gameCompleteOne(@Args('input') input: GameCompleteInput): Promise<boolean> {
    return this.service.completeOne(input)
  }
}
