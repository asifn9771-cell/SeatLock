require('dotenv').config();
const http=require('http');
const {Server}=require('socket.io');
const app=require('./src/app');
const connectDB=require('./src/db/db');
const {cleanupExpiredHolds}=require('./src/controllers/hold.controller');

connectDB();

const server=http.createServer(app);

const io=new Server(server,{
    cors:{
        origin:process.env.CLIENT_URL || true,
        credentials:true
    },
});

app.set('io',io);

io.on('connection',(socket)=>{
    socket.on('event:join',(eventId)=>socket.join(`event:${eventId}`));
    socket.on('event:leave',(eventId)=>socket.leave(`event:${eventId}`));
});

setInterval(()=>cleanupExpiredHolds(io).catch(console.error),15000).unref();

server.listen(process.env.PORT,()=>{
    console.log(`Server is running on port ${process.env.PORT}`);
})
