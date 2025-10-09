import { Field, Int, ObjectType } from '@nestjs/graphql'
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@ObjectType()
@Entity()
export class User {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number

  @Field()
  @Column()
  firstName: string

  @Field()
  @Column()
  lastName: string

  @Field()
  @Column()
  rank: number

  @Field()
  @Column()
  points: number

  @Field()
  @Column()
  playedCount: number

  @Field()
  @Column()
  winsCount: number

  @Field()
  @Column()
  lossesCount: number

  @Field()
  @Column()
  wonSetsCount: number

  @Field()
  @Column()
  lostSetsCount: number

  @Field()
  @Column()
  wonPointsCount: number

  @Field()
  @Column()
  lostPointsCount: number
}
