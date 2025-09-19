import {pool} from './db.js';

export const verifyDBConnection = async () => {
    try{
        const connection = await pool.getConnection();
        await connection.ping();
        console.log(`DB Connection Successful with host : ${connection.config.host}`);
        connection.release();
    }catch(err){
        console.log(`Err caught with message : ${err.message}`);
        process.exit(1);
    }
};