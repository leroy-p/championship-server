import { Field, Int, ObjectType } from '@nestjs/graphql'
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { User } from '../user/entity'

@ObjectType()
@Entity()
export class Game {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id: number

  @Field(() => Int)
  @Column()
  index: number

  @Field(() => Int)
  @Column()
  user1Id: number

  @Field(() => User)
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user1Id' })
  user1: User

  @Field(() => Int)
  @Column()
  user2Id: number

  @Field(() => User)
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user2Id' })
  user2: User

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true })
  scoreSet1User1: number | null

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true })
  scoreSet1User2: number | null

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true })
  scoreSet2User1: number | null

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true })
  scoreSet2User2: number | null

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true })
  scoreSet3User1: number | null

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true })
  scoreSet3User2: number | null

  @Field(() => Int, { nullable: true })
  @Column({ nullable: true })
  winner: number | null
}
