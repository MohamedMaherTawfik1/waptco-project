import * as mysql from 'mysql2';
import { utcMysqlDriver } from './utc-mysql-driver';

jest.mock('mysql2', () => ({ createPool: jest.fn() }));

it('initializes each checkout before handing it to TypeORM and destroys failed connections', () => {
  const queries: Array<(error: Error | null) => void> = [];
  const connection = {
    query: jest.fn((_sql: string, callback: (error: Error | null) => void) => {
      queries.push(callback);
    }),
    destroy: jest.fn(),
  };
  const getConnection = jest.fn((callback) => callback(null, connection));
  (mysql.createPool as jest.Mock).mockReturnValue({ getConnection });
  const pool = utcMysqlDriver.createPool({});
  const first = jest.fn();
  const second = jest.fn();
  pool.getConnection(first);
  expect(first).not.toHaveBeenCalled();
  expect(connection.query).toHaveBeenCalledWith(
    "SET SESSION time_zone = '+00:00'",
    expect.any(Function),
  );
  queries[0](null);
  expect(first).toHaveBeenCalledWith(null, connection);
  pool.getConnection(second);
  expect(second).not.toHaveBeenCalled();
  const failure = new Error('initialization failed');
  queries[1](failure);
  expect(connection.destroy).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledWith(failure, connection);
});
