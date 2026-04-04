const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Job Tracker Services...\n');

// Start Python parser service
console.log('🔧 Starting Python Parser Service...');
const pythonService = spawn('python', ['parser_service.py'], {
    stdio: 'inherit',
    cwd: __dirname
});

// Wait a moment for Python service to start
setTimeout(() => {
    console.log('\n🌐 Starting Node.js Application...');
    const nodeApp = spawn('node', ['server.js'], {
        stdio: 'inherit',
        cwd: __dirname
    });

    // Handle Node.js app exit
    nodeApp.on('close', (code) => {
        console.log(`\n❌ Node.js application exited with code ${code}`);
        pythonService.kill();
        process.exit(code);
    });

    // Handle Node.js app error
    nodeApp.on('error', (err) => {
        console.error('\n❌ Failed to start Node.js application:', err);
        pythonService.kill();
        process.exit(1);
    });
}, 2000);

// Handle Python service exit
pythonService.on('close', (code) => {
    console.log(`\n❌ Python parser service exited with code ${code}`);
    process.exit(code);
});

// Handle Python service error
pythonService.on('error', (err) => {
    console.error('\n❌ Failed to start Python parser service:', err);
    process.exit(1);
});

// Handle process termination
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down services...');
    pythonService.kill();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down services...');
    pythonService.kill();
    process.exit(0);
}); 