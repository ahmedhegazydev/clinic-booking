import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { APP_CONFIG, type AppConfig } from './config.js';
import { configureApp, setupSwagger } from './setup.js';

const app = await NestFactory.create(AppModule);
const config = app.get<AppConfig>(APP_CONFIG);
configureApp(app, config);
setupSwagger(app);
await app.listen(config.port);
console.log(`API on http://localhost:${config.port} (docs: /docs)`);
