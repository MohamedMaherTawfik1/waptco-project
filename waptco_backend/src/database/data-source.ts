import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { utcMysqlDriver } from './utc-mysql-driver';

loadEnv();

const required = [
  'DB_HOST',
  'DB_DATABASE',
  'DB_USERNAME',
  'DB_PASSWORD',
] as const;

for (const key of required) {
  if (process.env[key] === undefined) {
    throw new Error(`Missing ${key}`);
  }
}

export default new DataSource({
  type: 'mysql',
  timezone: 'Z',
  driver: utcMysqlDriver,
  connectorPackage: 'mysql2',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
  logging: process.env.APP_ENV === 'local',
});
