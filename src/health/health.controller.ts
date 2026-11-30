import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';

// Sonda de vida para PM2, nginx y verificaciones de despliegue.
// No consulta la base de datos: solo confirma que el proceso responde.
@Controller('health')
export class HealthController {
  @Get()
  @SkipThrottle()
  check(): { status: string } {
    return { status: 'ok' };
  }
}
