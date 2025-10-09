import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { User } from 'src/modules/user/entity'
import { Game } from './entity'
import { GameResolver } from './resolver'
import { GameService } from './service'

@Module({
  imports: [TypeOrmModule.forFeature([Game, User])],
  providers: [GameService, GameResolver],
  exports: [GameService],
})
export class GameModule {}
