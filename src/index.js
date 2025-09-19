import app from './app.js';
import {PORT as ENV_PORT} from './constants.js';
import {verifyDBConnection} from './config/verifyDbConnection.js';


const PORT = ENV_PORT ?? 3030;

const startServer = async () =>{
    try{
        await verifyDBConnection();
        app.listen(PORT,()=>{
            console.log(`Server started on ${PORT}`);
        });
    }catch(err){
        console.log(`Err caught with msg : ${err.message}`);
        process.exit(1);
    }
};

startServer();