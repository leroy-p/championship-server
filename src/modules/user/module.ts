import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Game } from '../game/entity'
import { User } from './entity'
import { UserResolver } from './resolver'
import { UserService } from './service'

@Module({
  imports: [TypeOrmModule.forFeature([User, Game])],
  providers: [UserService, UserResolver],
  exports: [UserService],
})
export class UserModule {}
