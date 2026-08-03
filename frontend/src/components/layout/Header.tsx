import { Button } from '@components/shared/Button';
import { Share, MoreVertical, PanelRight } from 'lucide-react';

export const Header = () => {
  return (
    <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4">
      {/* Título de la sesión */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="lg:hidden">
          <PanelRight className="h-5 w-5" />
        </Button>
        <h2 className="text-sm font-medium text-foreground">
          Nueva conversación
        </h2>
        <span className="text-xs text-muted-foreground">(editable)</span>
      </div>
      
      {/* Acciones */}
      <div className="flex items-center gap-2">
        {/* Selector de modelo (placeholder) */}
        <select className="h-9 px-3 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="gpt-4">GPT-4 Turbo</option>
          <option value="gpt-4o">GPT-4o</option>
          <option value="claude-3-opus">Claude 3 Opus</option>
          <option value="qwen-max">Qwen Max</option>
        </select>
        
        <Button variant="ghost" size="icon">
          <Share className="h-4 w-4" />
        </Button>
        
        <Button variant="ghost" size="icon">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
};
