import { Pool, types } from "pg";
import { loadConfig } from "./config";

types.setTypeParser(1082, (value) => value);

const config = loadConfig({databaseUrl: true, jwtSecret: false});
const isLocal: boolean = config.databaseUrl!.includes("localhost") ||config.databaseUrl!.includes("127.0.0.1");
export const pool = new Pool(
    {
        connectionString: config.databaseUrl,
        ssl: {
            rejectUnauthorized: !isLocal
        },
    }
);

export async function transaction(func: any, ...args: any[])
{
    const client = await pool.connect();
    try
    {
        await client.query("BEGIN");
        const result = await func(...args, client);
        await client.query("COMMIT");
        return result;
    }
    catch (e)
    {
        await client.query("ROLLBACK");
        throw e;
    }
    finally
    {
        client.release();
    }
}