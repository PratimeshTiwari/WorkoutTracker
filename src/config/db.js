import mysql from 'mysql2/promise';
import * as env from '../constants.js';


export const pool = mysql.createPool({
    host : env.DB_HOST, 
    user : env.DB_USER, 
    password : env.DB_PASS,
    database : env.DB_NAME
});


export const query = async (sql,params) =>{
    const connection = await pool.getConnection();
    try{
        const [result] = await connection.execute(sql,params);
        return result;
    }catch(err){
        console.log("Query Err : ",err);
    }finally{
        if(connection) connection.release();
    }
}