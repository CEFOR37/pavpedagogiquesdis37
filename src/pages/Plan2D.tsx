import React, { useState, useRef, useEffect, MouseEvent as ReactMouseEvent } from 'react';
import { useAppContext } from '../context';
import { Module, ModuleType } from '../types';
import { Plus, Maximize, Minus, Target } from 'lucide-react';
import { ModuleSidePanel } from '../components/ModuleSidePanel';
import { ModuleEditModal } from '../components/ModuleEditModal';

export function Plan2D() {
  const { state, dispatch } = useAppContext();
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [isEditingModal, setIsEditingModal] = useState(false);
  const [localModules, setLocalModules] = useState<Module[]>(state.modules);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    setLocalModules(state.modules);
  }, [state.modules]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const zoomFactor = -e.deltaY * 0.01;
      setZoom(z => Math.max(0.1, Math.min(5, z + zoomFactor)));
    } else {
      setPan({ x: pan.x - e.deltaX, y: pan.y - e.deltaY });
    }
  };

  const pxToMap = (clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const pt = svgRef.current.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svgRef.current.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const svgP = pt.matrixTransform(ctm.inverse());
    return {
      x: (svgP.x - pan.x) / zoom,
      y: (svgP.y - pan.y) / zoom
    };
  };

  const handleMouseDown = (e: ReactMouseEvent) => {
    const target = e.target as SVGElement;
    if (target.tagName === 'svg' || target.id === 'bg-grid') {
      setIsPanning(true);
      setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      setSelectedModule(null);
    }
  };

  const handleModuleMouseDown = (e: ReactMouseEvent, module: Module) => {
    e.stopPropagation();
    const mapPos = pxToMap(e.clientX, e.clientY);
    setDraggingId(module.id);
    setDragOffset({
      x: mapPos.x - module.x,
      y: mapPos.y - module.y
    });
    setSelectedModule(module);
  };

  const handleMouseMove = (e: ReactMouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - startPan.x,
        y: e.clientY - startPan.y
      });
    } else if (draggingId) {
      const mapPos = pxToMap(e.clientX, e.clientY);
      // Grille de snap à 10px (~1m à l'échelle)
      const snap = 10;
      setLocalModules(prev => prev.map(m => 
        m.id === draggingId 
          ? { 
              ...m, 
              x: Math.round((mapPos.x - dragOffset.x) / snap) * snap, 
              y: Math.round((mapPos.y - dragOffset.y) / snap) * snap 
            }
          : m
      ));
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (draggingId) {
      const updatedModule = localModules.find(m => m.id === draggingId);
      if (updatedModule) {
        dispatch({ type: 'UPDATE_MODULE', payload: updatedModule });
        if (selectedModule?.id === draggingId) {
          setSelectedModule(updatedModule);
        }
      }
      setDraggingId(null);
    }
  };

  const addModule = (type: ModuleType) => {
    // Échelle : 10 pixels = 1 mètre
    const defaultSurface = 50; 
    let defaultShape = { type, width: 100, height: 100, r: 50 };
    
    if (type === 'ZONE') {
      // Pour 50m², par exemple 10m x 5m = 100px x 50px
      defaultShape = { type, width: 100, height: 50, r: 0 };
    } else if (type === 'SILO') {
      // Pour 50m², r = sqrt(50 / PI) ≈ 4m = 40px
      defaultShape = { type, width: 0, height: 0, r: 40 };
    }

    const newModule: Module = {
      id: `mod_${Date.now()}`,
      name: `Nouveau ${type}`,
      description: '',
      status: 'Non démarré',
      phase: 'À définir',
      priority: 'Optionnel',
      budgetMin: 0,
      budgetMax: 0,
      surface: defaultSurface,
      deadline: new Date().toISOString(),
      risks: [],
      scenarios: [],
      regulations: [],
      x: -pan.x + 200,
      y: -pan.y + 200,
      shape: defaultShape,
      type,
      locked: false,
      layerId: 4,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    dispatch({ type: 'ADD_MODULE', payload: newModule });
    setSelectedModule(newModule);
  };

  return (
    <div className="flex h-full w-full relative overflow-hidden bg-gray-100">
      <div className="absolute top-4 left-4 z-10 flex gap-2">
        <div className="bg-white rounded-lg shadow p-2 flex gap-2">
          <button onClick={() => addModule('ZONE')} className="p-2 hover:bg-gray-100 rounded text-sm font-medium flex items-center gap-1"><Plus size={16}/> Zone</button>
          <button onClick={() => addModule('SILO')} className="p-2 hover:bg-gray-100 rounded text-sm font-medium flex items-center gap-1"><Plus size={16}/> Silo</button>
          <button onClick={() => addModule('PAVILLON')} className="p-2 hover:bg-gray-100 rounded text-sm font-medium flex items-center gap-1"><Plus size={16}/> Pavillon</button>
          <button onClick={() => addModule('VOIE')} className="p-2 hover:bg-gray-100 rounded text-sm font-medium flex items-center gap-1"><Plus size={16}/> Voie</button>
          <button onClick={() => addModule('BUFFER')} className="p-2 hover:bg-gray-100 rounded text-sm font-medium flex items-center gap-1"><Plus size={16}/> Buffer</button>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 z-10 bg-white rounded-lg shadow p-2 flex gap-2 items-center">
        <button onClick={() => setZoom(z => z * 1.2)} className="p-2 hover:bg-gray-100 rounded"><Plus size={18}/></button>
        <span className="text-sm font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom(z => z / 1.2)} className="p-2 hover:bg-gray-100 rounded"><Minus size={18}/></button>
        <div className="w-px h-6 bg-gray-200 mx-1"></div>
        <button onClick={() => { setZoom(1); setPan({x:0, y:0}); }} className="p-2 hover:bg-gray-100 rounded" title="Reset View"><Target size={18}/></button>
      </div>

      <div className="flex-1 overflow-hidden relative cursor-grab active:cursor-grabbing bg-[#f8fafc]"
           onWheel={handleWheel}
           onMouseDown={handleMouseDown}
           onMouseMove={handleMouseMove}
           onMouseUp={handleMouseUp}
           onMouseLeave={handleMouseUp}
      >
        <svg ref={svgRef} className="w-full h-full pointer-events-none">
          <defs>
            <pattern id="grid-small" width={10 * zoom} height={10 * zoom} patternUnits="userSpaceOnUse" patternTransform={`translate(${pan.x % (10*zoom)}, ${pan.y % (10*zoom)})`}>
              <path d={`M ${10*zoom} 0 L 0 0 0 ${10*zoom}`} fill="none" stroke="#e2e8f0" strokeWidth="0.5"/>
            </pattern>
            <pattern id="grid-large" width={100 * zoom} height={100 * zoom} patternUnits="userSpaceOnUse" patternTransform={`translate(${pan.x % (100*zoom)}, ${pan.y % (100*zoom)})`}>
              <path d={`M ${100*zoom} 0 L 0 0 0 ${100*zoom}`} fill="none" stroke="#cbd5e1" strokeWidth="1"/>
            </pattern>
            <pattern id="hatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#1e3a8a" strokeWidth="1" strokeOpacity="0.15"/>
            </pattern>
          </defs>
          <rect id="bg-grid-small" width="100%" height="100%" fill="url(#grid-small)" className="pointer-events-auto"/>
          <rect id="bg-grid-large" width="100%" height="100%" fill="url(#grid-large)" className="pointer-events-none"/>
          
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`} className="pointer-events-auto">
            {localModules.map(module => {
              const isSelected = selectedModule?.id === module.id;
              const isDragging = draggingId === module.id;

              return (
                <g 
                  key={module.id} 
                  transform={`translate(${module.x}, ${module.y})`}
                  onMouseDown={(e) => handleModuleMouseDown(e, module)}
                  onDoubleClick={(e) => { e.stopPropagation(); setIsEditingModal(true); }}
                  className={`cursor-move ${isDragging ? 'opacity-80' : 'hover:opacity-90'}`}
                >
                  <g filter={isSelected ? "drop-shadow(0px 4px 6px rgba(0,0,0,0.3))" : "drop-shadow(0px 2px 4px rgba(0,0,0,0.1))"}>
                    {module.shape.type === 'ZONE' && (
                      <g>
                        <rect width={module.shape.width} height={module.shape.height} fill="#e0f2fe" stroke="#0284c7" strokeWidth={isSelected ? 3/zoom : 1/zoom} />
                        <rect width={module.shape.width} height={module.shape.height} fill="url(#hatch)" />
                        {/* Cotations */}
                        <text x={module.shape.width!/2} y="-6" fill="#0369a1" fontSize={12/zoom} textAnchor="middle" className="pointer-events-none select-none">
                          {(module.shape.width! / 10).toFixed(1)}m
                        </text>
                        <text x="-6" y={module.shape.height!/2} fill="#0369a1" fontSize={12/zoom} textAnchor="middle" transform={`rotate(-90 -6 ${module.shape.height!/2})`} className="pointer-events-none select-none">
                          {(module.shape.height! / 10).toFixed(1)}m
                        </text>
                      </g>
                    )}
                    {module.shape.type === 'SILO' && (
                      <g>
                        <circle cx={module.shape.r} cy={module.shape.r} r={module.shape.r} fill="#e0f2fe" stroke="#0284c7" strokeWidth={isSelected ? 3/zoom : 1/zoom} />
                        <circle cx={module.shape.r} cy={module.shape.r} r={module.shape.r} fill="url(#hatch)" />
                        <text x={module.shape.r!} y={module.shape.r!} fill="#0369a1" fontSize={12/zoom} textAnchor="middle" dominantBaseline="middle" className="pointer-events-none select-none">
                          Ø {((module.shape.r! * 2) / 10).toFixed(1)}m
                        </text>
                      </g>
                    )}
                    {(module.shape.type === 'PAVILLON' || module.shape.type === 'VOIE' || module.shape.type === 'BUFFER') && (
                      <g>
                        <rect width={module.shape.width} height={module.shape.height} fill={module.shape.type === 'VOIE' ? '#f1f5f9' : '#e0f2fe'} stroke={module.shape.type === 'VOIE' ? '#475569' : '#0284c7'} strokeWidth={isSelected ? 3/zoom : 1/zoom} />
                        <text x={module.shape.width!/2} y="-6" fill={module.shape.type === 'VOIE' ? '#475569' : '#0369a1'} fontSize={12/zoom} textAnchor="middle" className="pointer-events-none select-none">
                          {(module.shape.width! / 10).toFixed(1)}m
                        </text>
                        <text x="-6" y={module.shape.height!/2} fill={module.shape.type === 'VOIE' ? '#475569' : '#0369a1'} fontSize={12/zoom} textAnchor="middle" transform={`rotate(-90 -6 ${module.shape.height!/2})`} className="pointer-events-none select-none">
                          {(module.shape.height! / 10).toFixed(1)}m
                        </text>
                      </g>
                    )}
                  </g>
                  
                  {/* Cartouche nom */}
                  <g transform={`translate(4, ${['ZONE', 'PAVILLON', 'VOIE', 'BUFFER'].includes(module.shape.type) ? 4 : module.shape.r! / 2})`}>
                    <rect x="0" y="0" width={module.name.length * (8.5/zoom) + 10/zoom} height={20/zoom} fill="rgba(255,255,255,0.85)" stroke="#e2e8f0" strokeWidth={1/zoom} rx={4/zoom} className="pointer-events-none" />
                    <text x={5/zoom} y={14/zoom} fill="#0f172a" fontSize={12 / zoom} fontWeight="bold" className="pointer-events-none select-none">
                      {module.name}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {selectedModule && !isEditingModal && (
        <ModuleSidePanel 
          module={selectedModule} 
          onEdit={() => setIsEditingModal(true)} 
          onClose={() => setSelectedModule(null)} 
        />
      )}

      {isEditingModal && selectedModule && (
        <ModuleEditModal 
          module={selectedModule} 
          onClose={() => setIsEditingModal(false)}
          onSave={(updated) => {
            dispatch({ type: 'UPDATE_MODULE', payload: updated });
            setSelectedModule(updated);
            setIsEditingModal(false);
          }}
        />
      )}
    </div>
  );
}
