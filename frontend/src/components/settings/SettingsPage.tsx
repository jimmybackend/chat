export const SettingsPage = () => {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-6">Configuración</h1>
      
      {/* Placeholder para Fase B */}
      <div className="text-muted-foreground">
        <p>Página de configuración en desarrollo...</p>
        <p className="mt-2 text-sm">
          Aquí se implementarán las preferencias a tres niveles:
        </p>
        <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
          <li>Usuario (tema, idioma, modelo por defecto)</li>
          <li>Proyecto (instrucciones específicas, archivos de referencia)</li>
          <li>Sesión (modelo usado, título, pinned/archived)</li>
        </ul>
      </div>
    </div>
  );
};
