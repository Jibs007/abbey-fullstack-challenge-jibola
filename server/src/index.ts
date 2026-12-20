import { app } from './app';
import { config } from './config';

app.listen(config.port, (err) => {
  if (err) throw err;
  console.log(`Mirror API on http://localhost:${config.port}`);
  console.log(config.mono ? 'Mono: enabled (sandbox)' : 'Mono: disabled');
});
