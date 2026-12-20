import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { Button } from './ui/button';

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const label = `Switch to ${dark ? 'light' : 'dark'} mode`;

  function toggle() {
    document.documentElement.classList.toggle('dark', !dark);
    localStorage.setItem('theme', dark ? 'light' : 'dark');
    setDark(!dark);
  }

  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} title={label} onClick={toggle}>
      {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </Button>
  );
}
