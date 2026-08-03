import { cn } from '@utils/cn';
import { Button } from '@components/shared/Button';
import { 
  MessageSquare, 
  Plus, 
  Folder, 
  ChevronRight, 
  Settings,
  Menu,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

// Datos mock para desarrollo (Fase B - UI estática)
const mockProjects = [
  { id: '1', name: 'Proyecto Alpha', color: '#6366f1', icon: 'folder', sessions: 3 },
  { id: '2', name: 'Refactor Backend', color: '#22c55e', icon: 'folder', sessions: 5 },
];

const mockRecentChats = [
  { id: '1', title: 'Ayuda con TypeScript', date: 'Hoy', projectId: null },
  { id: '2', title: 'Diseño de API REST', date: 'Hoy', projectId: '1' },
  { id: '3', title: 'Optimización de queries SQL', date: 'Ayer', projectId: '2' },
  { id: '4', title: 'Configuración de Docker', date: 'Últimos 7 días', projectId: null },
];

export const Sidebar = ({ collapsed, onToggle }: SidebarProps) => {
  return (
    <aside className={cn(
      'sidebar border-r border-border bg-card transition-all duration-300 ease-in-out',
      collapsed ? 'sidebar-collapsed' : 'w-64'
    )}>
      {/* Header del sidebar */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          {!collapsed && (
            <h1 className="text-lg font-semibold text-foreground">AI Chat</h1>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onToggle}
            className="ml-auto"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
        
        {/* Botón Nuevo Chat */}
        {!collapsed && (
          <Button className="w-full mt-4" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Nuevo chat
          </Button>
        )}
      </div>
      
      {/* Lista de Proyectos */}
      <div className="flex-1 overflow-y-auto p-2">
        {!collapsed && (
          <div className="mb-4">
            <h2 className="px-2 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Proyectos
            </h2>
            <div className="space-y-1">
              {mockProjects.map((project) => (
                <button
                  key={project.id}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors text-left group"
                >
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                  <Folder className="h-4 w-4" style={{ color: project.color }} />
                  <span className="text-sm truncate">{project.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {project.sessions}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* Chats Recientes */}
        <div>
          {!collapsed && (
            <h2 className="px-2 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Recientes
            </h2>
          )}
          <div className="space-y-1">
            {mockRecentChats.map((chat) => (
              <button
                key={chat.id}
                className={cn(
                  'w-full flex items-center gap-2 px-2 py-2 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors text-left',
                  collapsed && 'justify-center'
                )}
              >
                <MessageSquare className="h-4 w-4 flex-shrink-0" />
                {!collapsed && (
                  <>
                    <span className="text-sm truncate flex-1">{chat.title}</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      {/* Footer del sidebar */}
      <div className="p-2 border-t border-border">
        <button
          className={cn(
            'w-full flex items-center gap-2 px-2 py-2 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors',
            collapsed && 'justify-center'
          )}
        >
          <Settings className="h-4 w-4" />
          {!collapsed && <span className="text-sm">Configuración</span>}
        </button>
      </div>
    </aside>
  );
};
