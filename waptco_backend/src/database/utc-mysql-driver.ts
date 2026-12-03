import * as mysql from 'mysql2';

// TypeORM uses mysql2's callback pool API. Initialize every checkout, including
// reused connections, before TypeORM can issue a query on that connection.
export const utcMysqlDriver = {
  ...mysql,
  createPool(options: mysql.PoolOptions): mysql.Pool {
    const pool = mysql.createPool(options);
    const acquire = pool.getConnection.bind(pool);
    pool.getConnection = (callback) => {
      acquire((error, connection) => {
        if (error) return callback(error, connection);
        connection.query("SET SESSION time_zone = '+00:00'", (initError) => {
          if (initError) {
            connection.destroy();
            return callback(initError, connection);
          }
          callback(null, connection);
        });
      });
    };
    return pool;
  },
};
