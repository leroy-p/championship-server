
/*
 * -------------------------------------------------------
 * THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
 * -------------------------------------------------------
 */

/* tslint:disable */
/* eslint-disable */

export interface CreateUserInput {
    firstName: string;
    lastName?: Nullable<string>;
}

export interface UpdateUserInput {
    firstName?: Nullable<string>;
    id: number;
    lastName?: Nullable<string>;
}

export interface GameFindManyInput {
    index?: Nullable<number>;
}

export interface GameFindManyByUserInput {
    userId: number;
}

export interface GameCreateInput {
    index: number;
    user1Id: number;
    user2Id: number;
}

export interface GameCompleteInput {
    id: number;
    scoreSet1User1: number;
    scoreSet1User2: number;
    scoreSet2User1: number;
    scoreSet2User2: number;
    scoreSet3User1?: Nullable<number>;
    scoreSet3User2?: Nullable<number>;
}

export interface UserFindOneInput {
    id: number;
}

export interface UserCreateInput {
    firstName: string;
    lastName: string;
}

export interface UserUpdateInput {
    id: number;
    firstName?: Nullable<string>;
    lastName?: Nullable<string>;
}

export interface UserDeleteInput {
    id: number;
}

export interface IMutation {
    createUser(createUserInput: CreateUserInput): User | Promise<User>;
    removeUser(id: number): boolean | Promise<boolean>;
    updateUser(updateUserInput: UpdateUserInput): User | Promise<User>;
    gameCreateOne(input: GameCreateInput): boolean | Promise<boolean>;
    gameCreateManyFromUsers(): boolean | Promise<boolean>;
    gameCompleteOne(input: GameCompleteInput): boolean | Promise<boolean>;
    userCreateOne(input: UserCreateInput): boolean | Promise<boolean>;
    userCreateMany(input: UserCreateInput[]): boolean | Promise<boolean>;
    userUpdateOne(input: UserUpdateInput): boolean | Promise<boolean>;
    userDeleteOne(input: UserDeleteInput): boolean | Promise<boolean>;
}

export interface IQuery {
    findManyUser(): User[] | Promise<User[]>;
    findOneUser(id: number): Nullable<User> | Promise<Nullable<User>>;
    gameFindMany(input: GameFindManyInput): Game[] | Promise<Game[]>;
    gameFindManyByUser(input: GameFindManyByUserInput): Game[] | Promise<Game[]>;
    userFindMany(): User[] | Promise<User[]>;
    userFindOne(input: UserFindOneInput): Nullable<User> | Promise<Nullable<User>>;
}

export interface User {
    firstName: string;
    id: number;
    lastName: string;
    rank: number;
    points: number;
    playedCount: number;
    winsCount: number;
    lossesCount: number;
    wonSetsCount: number;
    lostSetsCount: number;
    wonPointsCount: number;
    lostPointsCount: number;
}

export interface Game {
    id: number;
    index: number;
    user1: User;
    user2: User;
    scoreSet1User1?: Nullable<number>;
    scoreSet1User2?: Nullable<number>;
    scoreSet2User1?: Nullable<number>;
    scoreSet2User2?: Nullable<number>;
    scoreSet3User1?: Nullable<number>;
    scoreSet3User2?: Nullable<number>;
    winner?: Nullable<number>;
}

type Nullable<T> = T | null;
