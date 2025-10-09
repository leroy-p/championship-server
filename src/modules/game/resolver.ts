import { Args, Mutation, Query, Resolver } from '@nestjs/graphql'
import type {
  Game,
  GameCompleteInput,
  GameCreateInput,
  GameFindManyByUserInput,
  GameFindManyInput,
} from '../../graphql/schema'
import { GameService } from './service'

@Resolver('Game')
export class GameResolver {
  constructor(private readonly service: GameService) {}

  @Query('gameFindMany')
  gameFindMany(@Args('input') input: GameFindManyInput): Promise<Game[]> {
    return this.service.findMany(input)
  }

  @Query('gameFindManyByUser')
  gameFindManyByUser(@Args('input') input: GameFindManyByUserInput): Promise<Game[]> {
    return this.service.findManyByUser(input)
  }

  @Mutation('gameCreateOne')
  gameCreateOne(@Args('input') input: GameCreateInput): Promise<boolean> {
    return this.service.createOne(input)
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
