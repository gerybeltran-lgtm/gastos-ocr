import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Camera, Upload, CheckCircle, FileText, RefreshCcw, DollarSign, Calendar, Hash, 
  User, ShieldAlert, History, Edit2, Trash2, X, PieChart, Users, Building2,
  ArrowRight, LogOut, AlertTriangle, ArrowDownCircle, Wallet, AlertCircle,
  HelpCircle, ChevronDown, HardDriveDownload, Ban, CreditCard, Receipt
} from 'lucide-react';
import { useGoogleLogin } from '@react-oauth/google';
import axios from 'axios';

const ADMIN_EMAILS = ["gerardo.beltran@e-voltage.cl", "jose.diaz@e-voltage.cl", "jorge.salas@e-voltage.cl"];
const APPROVER_EMAILS = ["gerardo.beltran@e-voltage.cl", "jose.diaz@e-voltage.cl"];
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const api = axios.create({ baseURL: API_URL, timeout: 60000 });

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('df_auth_expired'));
    }
    return Promise.reject(error);
  }
);

const authConfig = (extra = {}) => {
  const token = sessionStorage.getItem('df_gastos_access_token') || localStorage.getItem('df_gastos_access_token') || '';
  return {
    ...extra,
    headers: {
      ...(extra.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  };
};

const isRejectedOrVoid = (estado) => {
  const value = (estado || '').toLowerCase().trim();
  return ['rechazado', 'rechazada', 'anulado', 'anulada'].includes(value);
};

const isApprovedStatus = (estado) => ['aprobado', 'aprobada'].includes((estado || '').toLowerCase().trim());
const isPendingStatus = (estado) => [
  'pendiente de revisión', 'pendiente', 'pendiente_de_aprobacion', 'pendiente de aprobación'
].includes((estado || '').toLowerCase().trim());

const PROVIDER_NAMES_BY_RUT = {
  '893969004': 'Vitel S.A.',
  '833969004': 'Vitel S.A. (RUT OCR)',
  '797484709': 'Electricidad Guzmán',
  '96792430K': 'Sodimac S.A.',
  '891339003': 'Casa Royal / Prov.',
  '76219192K': 'Prov. Luminarias',
  '781316903': 'Prov. Materiales',
  '788855508': 'Prov. Insumos PC'
};

const normRutKey = (rut) => String(rut || '').replace(/[^0-9kK]/g, '').toUpperCase();
const getProviderDisplayName = (rut) => PROVIDER_NAMES_BY_RUT[normRutKey(rut)] || '';
const extractNcFolio = (descripcion) => {
  const txt = String(descripcion || '');
  const m1 = txt.match(/\[NC N°\s*([^\]]+)\]/i);
  if (m1) return m1[1].trim();
  const m2 = txt.match(/(?:nota de cr[eé]dito|NC)\s*[:\-°#]?\s*(\d{3,10})/i);
  return m2 ? m2[1].trim() : null;
};

const isValidExpense = (expense) => !isRejectedOrVoid(expense.estado)
  && !['Saldo Inicial', 'Ingreso de Dinero', 'Nota de Crédito'].includes(expense.tipo_transaccion);

const extractErrorMessage = (err, fallback) => {
  const detail = err?.response?.data?.detail ?? err?.response?.data?.error;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map(e => (typeof e === 'string' ? e : (e.msg || e.loc?.join('.') || JSON.stringify(e))))
      .join(', ');
  }
  return err?.message || fallback;
};

const HoverDropdown = ({ label, value, options, onChange, className = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef(null);

  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const toggleDropdown = () => setIsOpen(!isOpen);

  return (
    <div 
      ref={dropdownRef}
      className={`relative ${isOpen ? 'z-50' : 'z-40'}`}
    >
      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 pl-1">{label}</label>
      <div 
        onClick={toggleDropdown}
        className={`w-full sm:w-36 bg-white border border-slate-300 rounded-lg px-4 py-2 flex items-center justify-between cursor-pointer hover:border-amber-400 hover:ring-2 hover:ring-amber-500/20 transition-all h-[42px] ${className}`}
      >
        <span className="text-sm text-slate-700 truncate mr-2 font-medium">
          {options.find(o => o.value === value)?.label || 'Todos'}
        </span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </div>
      
      {/* Animated Dropdown Menu */}
      <div 
        className={`absolute top-full left-0 mt-2 w-full sm:w-48 bg-white border border-slate-200 rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] overflow-hidden transition-all duration-300 origin-top ${
          isOpen ? 'opacity-100 scale-y-100 translate-y-0' : 'opacity-0 scale-y-95 -translate-y-2 pointer-events-none'
        }`}
      >
        <div className="py-1.5 max-h-64 overflow-y-auto">
          {options.map((opt, i) => (
            <div
              key={i}
              onClick={() => {
                onChange(opt.value);
                setIsOpen(false);
              }}
              className={`px-4 py-2.5 text-sm cursor-pointer transition-colors flex items-center ${
                value === opt.value 
                  ? 'bg-amber-50 text-amber-700 font-bold border-l-2 border-amber-500' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-l-2 border-transparent'
              }`}
            >
              {opt.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Donut Chart Component for Rendición por Estado
const StatusDonutChart = ({ pending = 0, approved = 0, rejected = 0, voided = 0 }) => {
  const total = pending + approved + rejected + voided;
  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-slate-400 text-xs">
        <span>Sin datos de estado</span>
      </div>
    );
  }

  const pPend = Math.round((pending / total) * 100);
  const pAppr = Math.round((approved / total) * 100);
  const pRej = Math.round((rejected / total) * 100);
  const pVoid = Math.max(0, 100 - (pPend + pAppr + pRej));

  // Circumference for r=38 is 2 * PI * 38 = ~238.76
  const C = 238.76;
  const strokePend = (pPend / 100) * C;
  const strokeAppr = (pAppr / 100) * C;
  const strokeRej = (pRej / 100) * C;
  const strokeVoid = (pVoid / 100) * C;

  const offsetAppr = strokePend;
  const offsetRej = strokePend + strokeAppr;
  const offsetVoid = strokePend + strokeAppr + strokeRej;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col items-center justify-between">
      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 w-full text-center">
        Rendición por Estado
      </h3>

      <div className="relative w-36 h-36 flex items-center justify-center my-2">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f1f5f9" strokeWidth="16" />
          
          {/* Pendiente (Yellow) */}
          {strokePend > 0 && (
            <circle
              cx="50" cy="50" r="38" fill="transparent"
              stroke="#fbbf24" strokeWidth="16"
              strokeDasharray={`${strokePend} ${C - strokePend}`}
              strokeDashoffset="0"
            />
          )}

          {/* Aprobado (Green) */}
          {strokeAppr > 0 && (
            <circle
              cx="50" cy="50" r="38" fill="transparent"
              stroke="#10b981" strokeWidth="16"
              strokeDasharray={`${strokeAppr} ${C - strokeAppr}`}
              strokeDashoffset={`-${offsetAppr}`}
            />
          )}

          {/* Rechazado (Red) */}
          {strokeRej > 0 && (
            <circle
              cx="50" cy="50" r="38" fill="transparent"
              stroke="#f43f5e" strokeWidth="16"
              strokeDasharray={`${strokeRej} ${C - strokeRej}`}
              strokeDashoffset={`-${offsetRej}`}
            />
          )}

          {/* Anulado (Gray) */}
          {strokeVoid > 0 && (
            <circle
              cx="50" cy="50" r="38" fill="transparent"
              stroke="#94a3b8" strokeWidth="16"
              strokeDasharray={`${strokeVoid} ${C - strokeVoid}`}
              strokeDashoffset={`-${offsetVoid}`}
            />
          )}
        </svg>

        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-black text-slate-800">{total}</span>
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Docs</span>
        </div>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-3 text-[11px] font-semibold text-slate-600 w-full px-1">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"></span>
          <span className="truncate">Pendiente {pPend}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
          <span className="truncate">Aprobado {pAppr}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
          <span className="truncate">Rechazado {pRej}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0"></span>
          <span className="truncate">Anulado {pVoid}%</span>
        </div>
      </div>
    </div>
  );
};

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('df_gastos_user');
    const token = sessionStorage.getItem('df_gastos_access_token') || localStorage.getItem('df_gastos_access_token');
    if (!saved || !token) return null;
    try { return JSON.parse(saved); } catch { return null; }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('df_gastos_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('df_gastos_user');
    }
  }, [user]);

  const [activeTab, setActiveTab] = useState('scanner'); // 'scanner' | 'history' | 'admin'
  
  // Resilient Auth & Server states
  const [isAuthExpired, setIsAuthExpired] = useState(false);
  const [serverStatus, setServerStatus] = useState('checking'); // 'checking' | 'ready' | 'waking'
  const [hasDraft, setHasDraft] = useState(false);
  const [draftInfo, setDraftInfo] = useState(null);

  // Scanner States
  const [transactionType, setTransactionType] = useState(null);
  const [origenFondos, setOrigenFondos] = useState('');
  const [montoCaja, setMontoCaja] = useState('');
  const [montoNC, setMontoNC] = useState('');
  const [clasificacionSinRespaldo, setClasificacionSinRespaldo] = useState('');
  const [capitalEntregado, setCapitalEntregado] = useState(0);
  const [facturaAsociada, setFacturaAsociada] = useState('');
  const [numeroNotaCredito, setNumeroNotaCredito] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [file, setFile] = useState(null);
  const [manualFile, setManualFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [reviewData, setReviewData] = useState(null);
  const [fallbackData, setFallbackData] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [costCenter, setCostCenter] = useState("");
  const [department, setDepartment] = useState("");

  // History & Admin States
  const [expenses, setExpenses] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [filterDept, setFilterDept] = useState("");
  const [filterCostCenter, setFilterCostCenter] = useState("");
  const [filterUser, setFilterUser] = useState("");
  const [filterEstado, setFilterEstado] = useState("");
  const [filterTipo, setFilterTipo] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  
  // Edit States
  const [editingExpense, setEditingExpense] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editFile, setEditFile] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Custom UI Dialog
  const [dialog, setDialog] = useState({ isOpen: false, type: 'info', title: '', message: '', onConfirm: null });

  const showConfirm = (title, message, onConfirm) => setDialog({ isOpen: true, type: 'confirm', title, message, onConfirm });
  const showError = (title, message) => setDialog({ isOpen: true, type: 'error', title, message, onConfirm: null });
  const showSuccess = (title, message) => setDialog({ isOpen: true, type: 'success', title, message, onConfirm: null });

  const isAdmin = user && ADMIN_EMAILS.includes(user.email.toLowerCase());
  const isApprover = user && APPROVER_EMAILS.includes(user.email.toLowerCase());

  // Listener para expiración de sesión (401 global)
  useEffect(() => {
    const handleAuthExpired = () => setIsAuthExpired(true);
    window.addEventListener('df_auth_expired', handleAuthExpired);
    return () => window.removeEventListener('df_auth_expired', handleAuthExpired);
  }, []);

  // Ping proactivo para despertar contenedor en Render (Cold start)
  useEffect(() => {
    let isMounted = true;
    const checkServer = async () => {
      try {
        await api.get('/', { timeout: 8000 });
        if (isMounted) setServerStatus('ready');
      } catch {
        if (isMounted) setServerStatus('waking');
        const interval = setInterval(async () => {
          try {
            await api.get('/', { timeout: 15000 });
            if (isMounted) {
              setServerStatus('ready');
              clearInterval(interval);
            }
          } catch {
            // Esperando a que despierte
          }
        }, 4000);
        return () => clearInterval(interval);
      }
    };
    checkServer();
    return () => { isMounted = false; };
  }, []);

  // Verificar borrador guardado al cargar
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem('df_active_draft');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed?.reviewData) {
          setHasDraft(true);
          setDraftInfo(parsed);
        }
      }
    } catch (e) {
      console.error("Error leyendo borrador", e);
    }
  }, []);

  // Autoguardado de borrador mientras se completan datos
  useEffect(() => {
    if (reviewData) {
      try {
        localStorage.setItem('df_active_draft', JSON.stringify({
          reviewData,
          transactionType,
          origenFondos,
          facturaAsociada,
          numeroNotaCredito,
          department,
          costCenter,
          montoCaja,
          montoNC,
          timestamp: new Date().toISOString()
        }));
      } catch (e) {
        console.error("Error guardando borrador", e);
      }
    }
  }, [reviewData, transactionType, origenFondos, facturaAsociada, numeroNotaCredito, department, costCenter, montoCaja, montoNC]);

  const restoreDraft = () => {
    if (draftInfo?.reviewData) {
      setReviewData(draftInfo.reviewData);
      if (draftInfo.transactionType) setTransactionType(draftInfo.transactionType);
      if (draftInfo.origenFondos) setOrigenFondos(draftInfo.origenFondos);
      if (draftInfo.facturaAsociada) setFacturaAsociada(draftInfo.facturaAsociada);
      if (draftInfo.numeroNotaCredito) setNumeroNotaCredito(draftInfo.numeroNotaCredito);
      if (draftInfo.department) setDepartment(draftInfo.department);
      if (draftInfo.costCenter) setCostCenter(draftInfo.costCenter);
      if (draftInfo.montoCaja) setMontoCaja(draftInfo.montoCaja);
      if (draftInfo.montoNC) setMontoNC(draftInfo.montoNC);
      setHasDraft(false);
      setDraftInfo(null);
    }
  };

  const discardDraft = () => {
    localStorage.removeItem('df_active_draft');
    setHasDraft(false);
    setDraftInfo(null);
  };

  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const userInfo = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        if (!userInfo.data.email_verified || !userInfo.data.email?.toLowerCase().endsWith('@e-voltage.cl')) {
          throw new Error('Se requiere una cuenta corporativa @e-voltage.cl verificada.');
        }
        const expiresAt = Date.now() + (tokenResponse.expires_in || 3600) * 1000;
        sessionStorage.setItem('df_gastos_access_token', tokenResponse.access_token);
        localStorage.setItem('df_gastos_access_token', tokenResponse.access_token);
        localStorage.setItem('df_gastos_token_expires_at', expiresAt.toString());
        setUser({
          name: userInfo.data.name, 
          email: userInfo.data.email, 
          picture: userInfo.data.picture 
        });
        setIsAuthExpired(false);
      } catch (err) {
        console.error('Failed to fetch user info', err);
        alert(err.message || 'Error al obtener datos de Google.');
      }
    },
    prompt: 'select_account'
  });

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDropFile = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) {
      setFile(dropped);
      setError(null);
    }
  };

  const parseLiqTag = (comentarios) => {
    const m = String(comentarios || '').match(/\[LIQ:(\d{4}-\d{2})\|(POR PAGAR|PAGADO)\]/i);
    if (!m) return null;
    return { mes: m[1], estado: m[2].toUpperCase() };
  };

  const handleResolveSinRespaldo = async (exp, action) => {
    if (!isApprover) return;
    try {
      let payload = {
        departamento: exp.departamento || 'General',
        centro_costo: exp.centro_costo || 'General',
        rut_proveedor: exp.rut_proveedor || '',
        fecha_boleta: exp.fecha_boleta || '',
        monto_total: parseFloat(exp.monto_total || 0),
        tipo_transaccion: exp.tipo_transaccion || 'Sin Respaldo',
        origen_fondos: exp.origen_fondos || 'Cuentas por Recuperar',
        monto_caja: parseFloat(exp.monto_caja || 0),
        monto_nc: parseFloat(exp.monto_nc || 0),
        clasificacion_sin_respaldo: exp.clasificacion_sin_respaldo || '',
        estado: 'Aprobado',
        factura_asociada: exp.factura_asociada || '',
        comentarios_revisor: exp.comentarios_revisor || '',
        descripcion: exp.descripcion || '',
        link_drive: exp.link_drive || '',
      };

      if (action === 'boleta_manual') {
        payload.tipo_transaccion = 'Boleta';
        payload.origen_fondos = 'Caja Principal';
        payload.monto_caja = payload.monto_total;
        payload.monto_nc = 0;
        payload.comentarios_revisor = `${payload.comentarios_revisor ? payload.comentarios_revisor + ' | ' : ''}[Boleta Manual aprobada por Gerencia]`;
      } else if (action === 'liquidacion') {
        const defaultMes = new Date().toISOString().slice(0, 7);
        const mes = window.prompt('Ingresa el mes de liquidación de sueldo (formato AAAA-MM):', defaultMes);
        if (!mes) return;
        const cleanPrev = (payload.comentarios_revisor || '').replace(/\[LIQ:[^\]]+\]/gi, '').trim();
        payload.origen_fondos = 'Cuentas por Recuperar';
        payload.monto_caja = 0;
        payload.monto_nc = 0;
        payload.comentarios_revisor = `[LIQ:${mes.trim()}|POR PAGAR]${cleanPrev ? ' ' + cleanPrev : ''}`;
      } else if (action === 'marcar_pagado') {
        const currentTag = parseLiqTag(exp.comentarios_revisor);
        const mes = currentTag?.mes || new Date().toISOString().slice(0, 7);
        const cleanPrev = (payload.comentarios_revisor || '').replace(/\[LIQ:[^\]]+\]/gi, '').trim();
        payload.comentarios_revisor = `[LIQ:${mes}|PAGADO]${cleanPrev ? ' ' + cleanPrev : ''}`;
      }

      await api.put(`/expense/${exp.id}`, payload, authConfig());
      fetchHistory();
    } catch (err) {
      showError("Error al actualizar", extractErrorMessage(err, "No se pudo actualizar el registro."));
    }
  };

  const handleUpload = async () => {
    if (!file || !user) return;
    if (!department) {
      setError("Por favor selecciona un Departamento antes de enviar.");
      return;
    }
    if (!costCenter) {
      setError("Por favor ingresa un Centro de Costo antes de enviar.");
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userName', user.name);
    formData.append('userEmail', user.email);
    formData.append('department', department);
    formData.append('costCenter', costCenter);
    formData.append('skip_ocr', (transactionType === 'Saldo Inicial' || transactionType === 'Ingreso de Dinero' || transactionType === 'Sin Respaldo') ? 'true' : 'false');

    try {
      const response = await api.post('/upload-receipt', formData, authConfig());

      if (response.data.success) {
        setReviewData(response.data.data);
      } else {
        const msg = response.data.error || '';
        if (msg.includes('503') || msg.includes('unavailable')) {
          setError("El servidor está despertando. Por favor intenta de nuevo en unos segundos.");
        } else {
          setError(msg || "Error de lectura en el archivo. Puedes reintentar o ingresar los datos manualmente.");
          if (response.data.data) {
            setFallbackData(response.data.data);
          }
        }
      }
    } catch (err) {
      if (err.message?.includes('Network') || err.message?.includes('timeout')) {
        setError("No se pudo conectar con el servidor. Puede estar despertando, intenta de nuevo en unos segundos.");
      } else {
        setError("Error de conexión con el servidor: " + err.message);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveReceipt = async () => {
    setIsSaving(true);
    setError(null);
    try {
      let finalLinkDrive = reviewData.link_drive;
      
      if (manualFile && !finalLinkDrive) {
        const formData = new FormData();
        formData.append('file', manualFile);
        formData.append('userName', user.name);
        formData.append('userEmail', user.email);
        formData.append('department', department || reviewData.departamento);
        formData.append('costCenter', costCenter || reviewData.centro_costo);
        formData.append('skip_ocr', 'true');
        
        const uploadRes = await api.post('/upload-receipt', formData, authConfig());
        if (uploadRes.data.success && uploadRes.data.data.link_drive) {
           finalLinkDrive = uploadRes.data.data.link_drive;
        } else {
           setError("Error subiendo el archivo adjunto.");
           setIsSaving(false);
           return;
        }
      }

      let finalDescripcion = descripcion;
      if (transactionType === 'Nota de Crédito' && numeroNotaCredito.trim()) {
        const ncTag = `[NC N° ${numeroNotaCredito.trim()}]`;
        if (!finalDescripcion.includes(ncTag)) {
          finalDescripcion = finalDescripcion.trim() ? `${ncTag} ${finalDescripcion.trim()}` : ncTag;
        }
      }

      const payload = { 
        id: reviewData.id || undefined,
        usuario_nombre: user?.name || reviewData.usuario_nombre,
        usuario_email: user?.email || reviewData.usuario_email,
        departamento: department || reviewData.departamento || "General",
        centro_costo: costCenter || reviewData.centro_costo || "General",
        rut_proveedor: reviewData.rut_proveedor || '',
        rut_receptor: reviewData.rut_receptor || '',
        es_e_voltage: !!reviewData.es_e_voltage,
        fecha_boleta: reviewData.fecha_boleta || null,
        monto_total: parseFloat(reviewData.monto_total || 0),
        iva: reviewData.iva != null ? parseFloat(reviewData.iva) : 0,
        link_drive: finalLinkDrive || '', 
        tipo_transaccion: transactionType, 
        origen_fondos: origenFondos, 
        monto_caja: montoCaja ? parseFloat(montoCaja) : 0,
        monto_nc: montoNC ? parseFloat(montoNC) : 0,
        clasificacion_sin_respaldo: clasificacionSinRespaldo,
        factura_asociada: facturaAsociada, 
        descripcion: finalDescripcion 
      };
      const response = await api.post('/save-receipt', payload, authConfig());
      if (response.data.success) {
        setResult(response.data.data);
        setReviewData(null);
        setManualFile(null);
        localStorage.removeItem('df_active_draft');
        setHasDraft(false);
        setDraftInfo(null);
      } else {
        setError("Error guardando: " + response.data.error);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        setIsAuthExpired(true);
        setError("Tu sesión ha expirado o no es válida. Por favor, reconéctate con Google.");
      } else {
        const errorDetail = err.response?.data?.detail || err.response?.data?.error;
        if (typeof errorDetail === 'string') {
          setError(`Error guardando: ${errorDetail}`);
        } else if (Array.isArray(errorDetail)) {
          setError(`Error de validación: ${errorDetail.map(e => e.msg || e.loc?.join('.')).join(', ')}`);
        } else {
          setError("Error al guardar la boleta: " + (err.message || "Error de red o conexión"));
        }
      }
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setManualFile(null);
    setResult(null);
    setReviewData(null);
    setError(null);
    setTransactionType(null);
    setOrigenFondos('');
    setFacturaAsociada('');
    setNumeroNotaCredito('');
    setDescripcion('');
    localStorage.removeItem('df_active_draft');
    setHasDraft(false);
    setDraftInfo(null);
  };

  const resetAll = () => {
    setFile(null);
    setResult(null);
    setReviewData(null);
    setError(null);
    setCostCenter("");
    setDepartment("");
    localStorage.removeItem('df_active_draft');
    setHasDraft(false);
    setDraftInfo(null);
  };

  const goHome = () => {
    setActiveTab('scanner');
    setTransactionType(null);
    resetAll();
    resetForm();
  };

  const fetchHistory = useCallback(async () => {
    if (!user) return;
    setLoadingHistory(true);
    try {
      let response;
      if (activeTab === 'admin') {
        response = await api.get('/admin/history', authConfig());
      } else {
        response = await api.get('/history', authConfig());
      }

      if (response.data.success) {
        setExpenses(response.data.data);
      } else {
        console.error("Error backend:", response.data.error);
      }
    } catch (err) {
      console.error("Error fetching history", err);
    } finally {
      setLoadingHistory(false);
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (user && activeTab !== 'admin') {
      const fetchCapital = async () => {
        try {
          const res = await api.get('/capital', authConfig());
          if (res.data.success) setCapitalEntregado(parseFloat(res.data.monto_asignado) || 0);
        } catch (e) {
          console.error("Error fetching capital", e);
        }
      };
      fetchCapital();
    }
  }, [user, activeTab]);

  useEffect(() => {
    if ((activeTab === 'history' || activeTab === 'admin') && user) {
      queueMicrotask(fetchHistory);
    }
  }, [activeTab, user, fetchHistory]);

  const handleUpdateStatus = async (id, nuevoEstado) => {
    let comentarios = "";
    if (nuevoEstado === 'Rechazado' || nuevoEstado === 'Anulado') {
      const motivo = window.prompt(`Por favor, ingresa el motivo del ${nuevoEstado === 'Anulado' ? 'anulación' : 'rechazo'}:`);
      if (motivo === null) return;
      comentarios = motivo;
    }
    
    try {
      const res = await api.post('/update-expense-status', {
        id,
        estado: nuevoEstado,
        comentarios_revisor: comentarios
      }, authConfig());
      if (res.data && res.data.success === false) {
        showError("Error", res.data.error || "Hubo un error al actualizar el estado");
        return;
      }
      fetchHistory();
    } catch (err) {
      console.error("Error updating status", err);
      showError("Error", extractErrorMessage(err, "Hubo un error al actualizar el estado"));
    }
  };

  const handleDelete = async (id) => {
    showConfirm(
      "Eliminar Registro", 
      "¿Estás seguro de que quieres eliminar este gasto? Esta acción no se puede deshacer.", 
      async () => {
        setDialog({ isOpen: false });
        try {
          await api.delete(`/expense/${id}`, authConfig());
          fetchHistory();
        } catch (err) {
          console.error("Error deleting", err);
          showError("Error", extractErrorMessage(err, "Hubo un error al eliminar el registro."));
        }
      }
    );
  };

  const startEdit = (exp) => {
    setEditingExpense(exp);
    setEditFile(null);
    setEditForm({
      departamento: exp.departamento || 'General',
      centro_costo: exp.centro_costo || 'General',
      rut_proveedor: exp.rut_proveedor || '',
      fecha_boleta: exp.fecha_boleta || '',
      monto_total: exp.monto_total ?? 0,
      link_drive: exp.link_drive || '',
      tipo_transaccion: exp.tipo_transaccion || 'Boleta',
      origen_fondos: exp.origen_fondos || 'Caja Principal',
      monto_caja: exp.monto_caja || 0,
      monto_nc: exp.monto_nc || 0,
      clasificacion_sin_respaldo: exp.clasificacion_sin_respaldo || '',
      factura_asociada: exp.factura_asociada || '',
      descripcion: exp.descripcion || '',
      comentarios_revisor: exp.comentarios_revisor || '',
      estado: exp.estado || 'Pendiente de Revisión'
    });
  };

  const handleEditSubmit = async () => {
    setIsUpdating(true);
    try {
      let finalLinkDrive = editForm.link_drive;

      if (editFile) {
        const formData = new FormData();
        formData.append('file', editFile);
        formData.append('userName', user.name);
        formData.append('userEmail', user.email);
        formData.append('department', editForm.departamento || 'General');
        formData.append('costCenter', editForm.centro_costo || 'General');
        formData.append('skip_ocr', 'true');

        const uploadRes = await api.post('/upload-receipt', formData, authConfig());
        if (uploadRes.data.success && uploadRes.data.data?.link_drive) {
          finalLinkDrive = uploadRes.data.data.link_drive;
        } else {
          showError("Error al subir archivo", uploadRes.data?.error || "No se pudo subir el comprobante a Google Drive.");
          setIsUpdating(false);
          return;
        }
      }

      const payload = {
        ...editForm,
        link_drive: finalLinkDrive
      };

      const updateRes = await api.put(
        `/expense/${editingExpense.id}`,
        payload,
        authConfig()
      );
      if (updateRes.data && updateRes.data.success === false) {
        showError("Error", updateRes.data.error || "No se pudo actualizar el gasto.");
        setIsUpdating(false);
        return;
      }
      setEditingExpense(null);
      setEditFile(null);
      fetchHistory();
      showSuccess("Gasto Actualizado", "El registro y su documento de respaldo han sido actualizados correctamente.");
    } catch (err) {
      console.error("Error updating", err);
      showError("Error", extractErrorMessage(err, "Error al actualizar el gasto"));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleExport = async () => {
    const isFiltered = filterDept || filterCostCenter || filterUser;
    const mensaje = isFiltered 
      ? `Estás a punto de exportar a Google Sheets SOLO los ${filteredExpenses.length} registros que cumplen con tus filtros actuales.\n\nEsto sobrescribirá la planilla en Drive.\n\n¿Deseas continuar?`
      : `Estás a punto de exportar TODOS los registros (${filteredExpenses.length} en total) a Google Sheets.\n\nEsto sobrescribirá la planilla en Drive.\n\n¿Deseas continuar?`;
      
    showConfirm("Confirmar Exportación", mensaje, async () => {
      setDialog({ isOpen: false });
      setIsExporting(true);
      try {
        const headers = [
          "ID Gasto", 
          "Estado", 
          "Fecha Captura", 
          "Usuario", 
          "Email", 
          "Departamento", 
          "Centro de Costo", 
          "RUT Proveedor", 
          "Fecha Boleta", 
          "Monto Total", 
          "Monto Caja Principal",
          "Monto Casa Comercial (NC)",
          "IVA", 
          "Link Boleta",
          "Tipo Transacción",
          "Origen Fondos",
          "N° Doc / Fact. Asociada",
          "Descripción",
          "Comentarios Revisor"
        ];

        const dataRows = filteredExpenses.map(exp => [
          exp.id,
          exp.estado || "Pendiente de Revisión",
          exp.fecha_captura || "",
          exp.usuario_nombre || "",
          exp.usuario_email || "",
          exp.departamento || "",
          exp.centro_costo || "",
          exp.rut_proveedor || "",
          exp.fecha_boleta || "",
          exp.monto_total || 0,
          exp.monto_caja || 0,
          exp.monto_nc || 0,
          exp.iva || 0,
          exp.link_drive || "",
          exp.tipo_transaccion || "Boleta",
          exp.origen_fondos || "Caja Principal",
          exp.factura_asociada || "",
          exp.descripcion || "",
          exp.comentarios_revisor || ""
        ]);

        const rows = [headers, ...dataRows];

        const response = await api.post('/export-sheets', { rows }, authConfig());
        if (response.data.success) {
          showSuccess("¡Exportación Exitosa!", `Se han exportado ${dataRows.length} registros a Google Sheets correctamente.`);
        } else {
          showError("Error de Exportación", response.data.error || "Ocurrió un error en el servidor.");
        }
      } catch (err) {
        console.error("Export error", err);
        showError("Error de Red", "No se pudo conectar con el servidor para exportar a Sheets.");
      } finally {
        setIsExporting(false);
      }
    });
  };

  const uniqueCostCenters = [...new Set(expenses.map(exp => exp.centro_costo))].filter(Boolean).sort();
  const uniqueUsers = [...new Set(expenses.map(exp => exp.usuario_nombre))].filter(Boolean).sort();
  const uniqueEstados = [...new Set(expenses.map(exp => exp.estado || 'Pendiente de Revisión'))].filter(Boolean).sort();
  const uniqueTipos = [...new Set(expenses.map(exp => exp.tipo_transaccion || 'Boleta'))].filter(Boolean).sort();

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter(exp => {
      const matchDept = filterDept ? exp.departamento === filterDept : true;
      const matchCC = filterCostCenter ? exp.centro_costo === filterCostCenter : true;
      const matchUser = filterUser ? exp.usuario_nombre === filterUser : true;
      const matchEstado = filterEstado ? (exp.estado || 'Pendiente de Revisión') === filterEstado : true;
      const matchTipo = filterTipo ? (exp.tipo_transaccion || 'Boleta') === filterTipo : true;
      const matchSearch = !q || [
        exp.rut_proveedor,
        exp.factura_asociada,
        exp.descripcion,
        exp.centro_costo,
        exp.usuario_nombre,
        exp.tipo_transaccion,
        exp.origen_fondos,
        exp.comentarios_revisor,
        String(exp.monto_total || '')
      ].some(val => String(val || '').toLowerCase().includes(q));
      return matchDept && matchCC && matchUser && matchEstado && matchTipo && matchSearch;
    });
  }, [expenses, filterDept, filterCostCenter, filterUser, filterEstado, filterTipo, searchQuery]);

  // KPIs Financieros Segregados DealFlow v3.0 (5 Máscaras KPI + KAME ERP + Desglose Proveedor NC)
  const finanzas = useMemo(() => {
    // 1. Caja 1: Fondo Principal (Liquidez Bancaria)
    let totalAsignadoCaja = activeTab === 'admin' ? 0 : capitalEntregado;
    let gastosAprobadosCaja = 0;
    let pendienteAprobacionCaja = 0;

    // 2. Caja 2: Casa Comercial (Notas de Crédito + Desglose por Proveedor)
    let notasCreditoAprobadas = 0;
    let notasCreditoPendientes = 0;
    let gastosAprobadosNC = 0;
    let pendienteAprobacionNC = 0;
    const ncVendorMap = {};
    const linkedInvoicesSet = new Set();
    const ncsByInvoice = {};
    const invoicesByDoc = {};

    // 3 & 4. Liquidación de Sueldo vs Bandeja Sin Respaldo (Decisión Gerencia)
    let fondosSinRespaldoTotal = 0;
    let fondosSinRespaldoPendiente = 0;
    let fondosSinRespaldoAprobado = 0;
    let liquidacionPorPagar = 0;
    let liquidacionPagado = 0;
    const sinRespaldoPendienteItems = [];
    const liquidacionItems = [];

    // Métricas Globales / Admin
    let totalGastadoEmpresa = 0;
    let ivaAcumulado = 0;

    // Donut chart counts
    let countPendiente = 0;
    let countAprobado = 0;
    let countRechazado = 0;
    let countAnulado = 0;
    let totalMontoFiltered = 0;

    filteredExpenses.forEach(exp => {
      const monto = parseFloat(exp.monto_total) || 0;
      const mCaja = parseFloat(exp.monto_caja) || 0;
      const mNC = parseFloat(exp.monto_nc) || 0;
      const iva = parseFloat(exp.iva) || 0;
      const estadoNorm = (exp.estado || '').toLowerCase().trim();
      const isAppr = isApprovedStatus(exp.estado);
      const isPend = isPendingStatus(exp.estado);
      const isRej = estadoNorm === 'rechazado' || estadoNorm === 'rechazada';
      const isVoid = estadoNorm === 'anulado' || estadoNorm === 'anulada';
      const isFondoInjection = exp.tipo_transaccion === 'Saldo Inicial' || exp.tipo_transaccion === 'Ingreso de Dinero';
      const vendorKey = (exp.rut_proveedor || 'Sin RUT').trim();

      // Conteo para gráfico de estados (Inyecciones de fondos no distorsionan pendientes)
      if (isRej) countRechazado++;
      else if (isVoid) countAnulado++;
      else if (isFondoInjection || isAppr) countAprobado++;
      else if (isPend) countPendiente++;

      totalMontoFiltered += monto;

      // Si está Rechazado o Anulado, no afecta los saldos vivos de las cajas
      if (isRejectedOrVoid(exp.estado)) return;

      // Inyecciones de Fondos / Saldos Iniciales (Caja 1)
      if (isFondoInjection) {
        totalAsignadoCaja += monto;
      }
      // Notas de Crédito (Caja 2 — simetría entre Aprobadas y Pendientes + desglose por RUT)
      else if (exp.tipo_transaccion === 'Nota de Crédito') {
        const refNorm = String(exp.factura_asociada || '').replace(/\s+/g, '').replace(/^0+/, '').toUpperCase();
        if (refNorm) {
          linkedInvoicesSet.add(refNorm);
          if (!ncsByInvoice[refNorm]) ncsByInvoice[refNorm] = [];
          ncsByInvoice[refNorm].push({
            id: exp.id,
            folio: extractNcFolio(exp.descripcion),
            monto,
            link_drive: exp.link_drive || ''
          });
        }
        ncVendorMap[vendorKey] = (ncVendorMap[vendorKey] || 0) + monto;
        if (isAppr) {
          notasCreditoAprobadas += monto;
          ivaAcumulado += iva;
        } else if (isPend) {
          notasCreditoPendientes += monto;
        }
      }
      // Gastos Operativos / Boletas / Facturas / Sin Respaldo
      else {
        if (exp.tipo_transaccion === 'Factura' && exp.factura_asociada) {
          const docNorm = String(exp.factura_asociada).replace(/\s+/g, '').replace(/^0+/, '').toUpperCase();
          if (docNorm && !invoicesByDoc[docNorm]) {
            invoicesByDoc[docNorm] = {
              id: exp.id,
              doc: exp.factura_asociada,
              monto,
              link_drive: exp.link_drive || ''
            };
          }
        }
        if (isAppr) {
          totalGastadoEmpresa += monto;
          ivaAcumulado += iva;
        }

        const isSinRespaldo =
          exp.tipo_transaccion === 'Gasto Sin Respaldo' ||
          exp.tipo_transaccion === 'Sin Respaldo' ||
          exp.origen_fondos === 'Cuentas por Recuperar';

        if (isSinRespaldo) {
          // Separación v3.0: Pendientes van a Bandeja Gerencia (Máscara 5), Aprobados van a Liquidación (Máscara 4)
          fondosSinRespaldoTotal += monto;
          const liqTag = parseLiqTag(exp.comentarios_revisor);
          if (isAppr || liqTag) {
            fondosSinRespaldoAprobado += monto;
            const estadoLiq = liqTag?.estado || 'POR PAGAR';
            const mesLiq = liqTag?.mes || (exp.fecha_boleta || exp.fecha_captura || '').slice(0, 7) || 'Sin mes';
            if (estadoLiq === 'PAGADO') liquidacionPagado += monto;
            else liquidacionPorPagar += monto;
            liquidacionItems.push({ ...exp, _mesLiq: mesLiq, _estadoLiq: estadoLiq });
          } else {
            fondosSinRespaldoPendiente += monto;
            sinRespaldoPendienteItems.push(exp);
          }
        } else {
          // Determinar cómo se financia este gasto (Caja 1 vs Caja 2)
          let deducirCaja = 0;
          let deducirNC = 0;

          if (exp.origen_fondos === 'Fondos Mixtos') {
            deducirCaja = mCaja;
            deducirNC = mNC;
          } else if (exp.origen_fondos === 'Casa Comercial') {
            deducirNC = monto;
          } else {
            deducirCaja = monto;
          }

          if (deducirNC > 0) {
            ncVendorMap[vendorKey] = (ncVendorMap[vendorKey] || 0) - deducirNC;
          }

          // Impacto en Caja 1 (Fondo Principal)
          if (isAppr) {
            gastosAprobadosCaja += deducirCaja;
          } else if (isPend) {
            pendienteAprobacionCaja += deducirCaja;
          }

          // Impacto en Caja 2 (Casa Comercial)
          if (isAppr) {
            gastosAprobadosNC += deducirNC;
          } else if (isPend) {
            pendienteAprobacionNC += deducirNC;
          }
        }
      }
    });

    // Fórmulas v3.1 (5 Máscaras KPI — Tarjeta 1 incluye Sin Respaldo Pendientes hasta resolución de Gerencia):
    const totalGastadoCaja = gastosAprobadosCaja + pendienteAprobacionCaja;
    const totalARendir = totalAsignadoCaja - gastosAprobadosCaja;
    const pendienteGlobal = pendienteAprobacionCaja + fondosSinRespaldoPendiente;
    const totalDesembolsadoGlobal = totalGastadoCaja + fondosSinRespaldoPendiente;
    const saldoPorRendir = totalARendir - pendienteGlobal;
    const pctAvanceCaja = totalDesembolsadoGlobal > 0 ? Math.round((gastosAprobadosCaja / totalDesembolsadoGlobal) * 100) : 100;

    // CAJA 2 (Casa Comercial — saldo superior solo Aprobados, proyectado incluye ambos pendientes):
    const totalCasaComercial = notasCreditoAprobadas - gastosAprobadosNC;
    const saldoEnCasaComercial = totalCasaComercial + notasCreditoPendientes - pendienteAprobacionNC;
    const casaComercialByVendor = Object.entries(ncVendorMap)
      .filter(([, saldo]) => Math.abs(saldo) > 0.5)
      .sort((a, b) => b[1] - a[1]);

    // CAJA 3/4/5:
    const porRecuperarLiquidacion = fondosSinRespaldoTotal;

    const totalRegistros = countPendiente + countAprobado + countRechazado + countAnulado;
    const pctPendiente = totalRegistros > 0 ? Math.round((countPendiente / totalRegistros) * 100) : 0;
    const pctAprobado = totalRegistros > 0 ? Math.round((countAprobado / totalRegistros) * 100) : 0;
    const pctRechazado = totalRegistros > 0 ? Math.round((countRechazado / totalRegistros) * 100) : 0;
    const pctAnulado = totalRegistros > 0 ? Math.max(0, 100 - (pctPendiente + pctAprobado + pctRechazado)) : 0;

    return {
      totalAsignadoCaja,
      gastosAprobadosCaja,
      totalGastadoCaja,
      totalDesembolsadoGlobal,
      pendienteGlobal,
      totalARendir,
      pendienteAprobacionCaja,
      saldoPorRendir,
      pctAvanceCaja,
      totalCasaComercial,
      saldoEnCasaComercial,
      notasCreditoPendientes,
      pendienteAprobacionNC,
      casaComercialByVendor,
      porRecuperarLiquidacion,
      fondosSinRespaldoPendiente,
      fondosSinRespaldoAprobado,
      liquidacionPorPagar,
      liquidacionPagado,
      liquidacionItems,
      sinRespaldoPendienteItems,
      linkedInvoicesSet,
      ncsByInvoice,
      invoicesByDoc,
      totalGastadoEmpresa,
      ivaAcumulado,
      totalMontoFiltered,
      countPendiente,
      countAprobado,
      countRechazado,
      countAnulado,
      totalRegistros,
      pctPendiente,
      pctAprobado,
      pctRechazado,
      pctAnulado
    };
  }, [filteredExpenses, capitalEntregado, activeTab]);

  const totalSpent = finanzas.totalGastadoEmpresa;
  const ivaAcumulado = finanzas.ivaAcumulado;
  const totalInvoices = filteredExpenses.length;

  const expensesByDept = useMemo(() => {
    const res = {};
    filteredExpenses.forEach(exp => {
      if (isValidExpense(exp)) {
        res[exp.departamento] = (res[exp.departamento] || 0) + (parseFloat(exp.monto_total) || 0);
      }
    });
    return Object.entries(res).sort((a,b) => b[1] - a[1]);
  }, [filteredExpenses]);

  const expensesByUser = useMemo(() => {
    const res = {};
    filteredExpenses.forEach(exp => {
      if (isValidExpense(exp)) {
        res[exp.usuario_nombre] = (res[exp.usuario_nombre] || 0) + (parseFloat(exp.monto_total) || 0);
      }
    });
    return Object.entries(res).sort((a,b) => b[1] - a[1]);
  }, [filteredExpenses]);

  const expensesByCostCenter = useMemo(() => {
    const res = {};
    filteredExpenses.forEach(exp => {
      if (exp.centro_costo && isValidExpense(exp)) {
        res[exp.centro_costo] = (res[exp.centro_costo] || 0) + (parseFloat(exp.monto_total) || 0);
      }
    });
    return Object.entries(res).sort((a,b) => b[1] - a[1]);
  }, [filteredExpenses]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-sky-100 selection:text-sky-900 pb-16">
        
        {/* HEADER */}
        <header className="bg-white border-b border-slate-100 sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            
            {/* Left: App Branding */}
            <button onClick={goHome} className="flex items-center gap-3 hover:opacity-80 transition-opacity text-left outline-none" title="Volver al Inicio">
              <img src="/icon-192.png" alt="DealFlow Gastos" className="shrink-0 h-10 w-10 rounded-[10px] shadow-sm" />
              
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h1 className="text-[17px] font-bold text-[#1e293b] tracking-tight leading-none">DealFlow Gastos</h1>
                  <span className="bg-[#0f172a] text-[#38bdf8] text-[10px] font-bold px-1.5 py-0.5 rounded leading-none">v3.0</span>
                </div>
                <p className="text-[10px] uppercase tracking-widest text-[#94a3b8] font-bold mt-1 leading-none">Plataforma de Rendiciones</p>
              </div>
            </button>

            {/* Right: Company Logo Pill & User Profile */}
            <div className="flex items-center gap-3 sm:gap-5 shrink-0">
              {serverStatus === 'waking' && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[11px] font-medium animate-pulse" title="El servidor se está iniciando en Render">
                  <RefreshCcw className="h-3 w-3 animate-spin" /> Conectando servidor...
                </div>
              )}
              {serverStatus === 'ready' && (
                <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-medium" title="Servidor listo y conectado">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Servidor conectado
                </div>
              )}

              <button
                onClick={() => setShowGuide(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-lg text-xs font-bold transition-colors"
                title="Abrir Instructivo de Uso y Lógica Matemática v3.0"
              >
                <HelpCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Ver Instructivo</span>
              </button>

              <div className="hidden sm:flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <img src="/logo.png" alt="E-Voltage" className="object-contain shrink-0 h-6" />
                <span className="text-[11px] text-slate-400 font-medium border-l border-slate-200 pl-3">Powered by DealFlow</span>
              </div>
              
              {user && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <div className="hidden sm:block text-right">
                      {isAdmin && <p className="text-[9px] text-sky-500 font-bold uppercase tracking-widest leading-none mb-1">Administrador</p>}
                      <p className="text-sm font-bold text-slate-700 leading-none">{user.name}</p>
                    </div>
                    {user.picture ? (
                      <img src={user.picture} alt="Profile" className="h-8 w-8 rounded-full border border-slate-200 shadow-sm" />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      localStorage.removeItem('df_gastos_user');
                      localStorage.removeItem('df_gastos_access_token');
                      localStorage.removeItem('df_gastos_token_expires_at');
                      localStorage.removeItem('df_active_draft');
                      sessionStorage.removeItem('df_gastos_access_token');
                      setUser(null);
                      setFile(null);
                      setResult(null);
                      setError(null);
                    }}
                    title="Cerrar sesión"
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100 flex items-center justify-center"
                  >
                    <LogOut className="h-4.5 w-4.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {/* TABS */}
          {user && (
            <div className="max-w-7xl mx-auto px-4 flex gap-2 sm:gap-3 mt-4 mb-2">
              <button 
                onClick={() => {setActiveTab('scanner'); setFilterDept(''); setFilterCostCenter(''); setFilterUser('');}}
                className={`flex-1 px-2 sm:px-4 py-2 rounded-lg font-medium text-[12px] sm:text-[13px] whitespace-nowrap transition-all duration-200 ${activeTab === 'scanner' ? 'bg-indigo-50 text-indigo-600 shadow-sm border border-indigo-100' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
              >
                <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <Camera className="h-4 w-4" /> Registrar Documento
                </div>
              </button>
              <button 
                onClick={() => {setActiveTab('history'); setFilterDept(''); setFilterCostCenter(''); setFilterUser('');}}
                className={`flex-1 px-2 sm:px-4 py-2 rounded-lg font-medium text-[12px] sm:text-[13px] whitespace-nowrap transition-all duration-200 ${activeTab === 'history' ? 'bg-purple-50 text-purple-600 shadow-sm border border-purple-100' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
              >
                <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                  <History className="h-4 w-4" /> Mi Historial
                </div>
              </button>
              {isAdmin && (
                <button 
                  onClick={() => {setActiveTab('admin'); setFilterDept(''); setFilterCostCenter(''); setFilterUser('');}}
                  className={`flex-1 px-2 sm:px-4 py-2 rounded-lg font-medium text-[12px] sm:text-[13px] whitespace-nowrap transition-all duration-200 ${activeTab === 'admin' ? 'bg-sky-50 text-sky-600 shadow-sm border border-sky-100' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
                >
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                    <PieChart className="h-4 w-4" /> Panel Admin
                  </div>
                </button>
              )}
            </div>
          )}
        </header>

        <main className="max-w-7xl mx-auto px-4 py-8">
          {hasDraft && !reviewData && user && (
            <div className="mb-6 bg-gradient-to-r from-amber-50 to-amber-100/60 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-fade-in">
              <div className="flex items-center gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Rendición pendiente sin guardar</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Detectamos datos de una boleta previa ({draftInfo?.reviewData?.proveedor || 'Sin proveedor'} - ${parseFloat(draftInfo?.reviewData?.monto_total || 0).toLocaleString('es-CL')}). ¿Deseas recuperarla?
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
                <button 
                  onClick={restoreDraft} 
                  className="flex-1 sm:flex-none px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                >
                  <CheckCircle className="h-4 w-4" /> Recuperar Datos
                </button>
                <button 
                  onClick={discardDraft} 
                  className="flex-1 sm:flex-none px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-xs font-semibold transition-colors"
                >
                  Descartar
                </button>
              </div>
            </div>
          )}
          {!user ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 flex flex-col items-center text-center max-w-md mx-auto mt-16 bg-white">
              <img src="/icon-192.png" alt="DealFlow Gastos" className="h-20 w-20 rounded-2xl shadow-md mb-6" />
              <h2 className="text-3xl font-bold text-slate-800 mb-3">Acceso Restringido</h2>
              <p className="text-slate-500 mb-8 leading-relaxed">Inicia sesión con tu cuenta corporativa para gestionar y rendir gastos.</p>
              <div className="transform hover:scale-105 transition-transform duration-300">
                <button
                  onClick={() => login()}
                  className="flex items-center gap-3 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2.5 px-6 rounded-full shadow-sm transition-colors"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Acceder con Google
                </button>
              </div>
            </div>
          ) : activeTab === 'scanner' ? (
            /* TAB SCANNER */
            !transactionType ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden max-w-4xl mx-auto p-8 mt-4">
                <div className="text-center mb-10">
                  <h2 className="text-3xl font-black text-slate-800 mb-3 tracking-tight">¿Qué acción deseas realizar?</h2>
                  <p className="text-slate-500 font-medium">Selecciona el tipo de transacción para continuar.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">Rendición de Gastos</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button onClick={() => setTransactionType('Boleta')} className="group p-4 bg-white border-2 border-slate-100 hover:border-[#38bdf8] rounded-xl flex flex-col items-center justify-center gap-2 transition-all hover:shadow-md">
                        <div className="h-10 w-10 bg-sky-50 text-[#38bdf8] rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"><FileText className="h-5 w-5" /></div>
                        <span className="font-bold text-slate-700 text-sm">Rendición por Boleta</span>
                      </button>
                      
                      <button onClick={() => setTransactionType('Factura')} className="group p-4 bg-white border-2 border-slate-100 hover:border-[#38bdf8] rounded-xl flex flex-col items-center justify-center gap-2 transition-all hover:shadow-md">
                        <div className="h-10 w-10 bg-sky-50 text-[#38bdf8] rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"><FileText className="h-5 w-5" /></div>
                        <span className="font-bold text-slate-700 text-sm">Rendición por Factura</span>
                      </button>
                      
                      <button onClick={() => setTransactionType('Sin Respaldo')} className="group p-4 bg-white border-2 border-slate-100 hover:border-amber-400 rounded-xl flex flex-col items-center justify-center gap-2 transition-all hover:shadow-md sm:col-span-2">
                        <div className="h-10 w-10 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"><AlertTriangle className="h-5 w-5" /></div>
                        <span className="font-bold text-slate-700 text-sm">Gasto Sin Respaldo</span>
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">Gestión de Fondos</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button onClick={() => setTransactionType('Ingreso de Dinero')} className="group p-4 bg-white border-2 border-slate-100 hover:border-emerald-400 rounded-xl flex flex-col items-center justify-center gap-2 transition-all hover:shadow-md">
                        <div className="h-10 w-10 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"><ArrowDownCircle className="h-5 w-5" /></div>
                        <span className="font-bold text-slate-700 text-sm text-center">Ingreso de Dinero</span>
                      </button>
                      
                      <button onClick={() => setTransactionType('Saldo Inicial')} className="group p-4 bg-white border-2 border-slate-100 hover:border-emerald-400 rounded-xl flex flex-col items-center justify-center gap-2 transition-all hover:shadow-md">
                        <div className="h-10 w-10 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"><Wallet className="h-5 w-5" /></div>
                        <span className="font-bold text-slate-700 text-sm text-center">Saldo Inicial</span>
                      </button>
                      
                      <button onClick={() => setTransactionType('Nota de Crédito')} className="group p-4 bg-white border-2 border-slate-100 hover:border-purple-400 rounded-xl flex flex-col items-center justify-center gap-2 transition-all hover:shadow-md sm:col-span-2">
                        <div className="h-10 w-10 bg-purple-50 text-purple-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"><RefreshCcw className="h-5 w-5" /></div>
                        <span className="font-bold text-slate-700 text-sm">Nota de Crédito</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : !result ? (
              reviewData ? (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden max-w-lg mx-auto">
                  <div className="p-8">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-bold text-slate-800">Completar Datos</h2>
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold uppercase">{transactionType}</span>
                    </div>
                    
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">
                            RUT Proveedor {transactionType === 'Factura' ? <span className="text-rose-500 font-bold">*</span> : <span className="text-slate-400 font-normal lowercase">(opcional)</span>}
                          </label>
                          <input 
                            type="text" 
                            value={reviewData.rut_proveedor} 
                            onChange={(e) => setReviewData({...reviewData, rut_proveedor: e.target.value})} 
                            className={`w-full bg-slate-50 border ${transactionType === 'Factura' && !reviewData.rut_proveedor?.trim() ? 'border-amber-400 focus:border-rose-500' : 'border-slate-200'} rounded-lg px-3 py-2 text-sm font-semibold`} 
                            placeholder={transactionType === 'Factura' ? "Obligatorio (Ej: 76.882.560-4)" : "Opcional"} 
                          />
                        </div>
                        {transactionType !== 'Nota de Crédito' && (
                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">N° Documento</label>
                            <input type="text" value={facturaAsociada} onChange={(e) => setFacturaAsociada(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm" placeholder="Opcional" />
                          </div>
                        )}
                        {transactionType === 'Nota de Crédito' && (
                          <div>
                            <label className="block text-xs font-bold text-purple-600 mb-1 uppercase">N° Nota de Crédito *</label>
                            <input type="text" value={numeroNotaCredito} onChange={(e) => setNumeroNotaCredito(e.target.value)} placeholder="Obligatorio (Ej: 94070)" className={`w-full bg-purple-50 border ${!numeroNotaCredito.trim() ? 'border-rose-400' : 'border-purple-200'} rounded-lg px-3 py-2 text-sm font-bold`} />
                          </div>
                        )}
                      </div>
                      {transactionType === 'Nota de Crédito' && (
                        <div>
                          <label className="block text-xs font-bold text-purple-600 mb-1 uppercase">Factura Asociada *</label>
                          <input type="text" value={facturaAsociada} onChange={(e) => setFacturaAsociada(e.target.value)} placeholder="Ej: 1558175" className="w-full bg-purple-50 border border-purple-200 rounded-lg px-3 py-2 text-sm font-bold" />
                        </div>
                      )}

                      {transactionType === 'Factura' && (
                        <div className="mt-2">
                          {reviewData.es_e_voltage ? (
                            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-800 text-xs font-bold">
                              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                              <span>Factura emitida a E-Voltage SpA (RUT: 77.170.063-2)</span>
                            </div>
                          ) : (
                            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-amber-800 text-xs font-medium">
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold">Verificación de Receptor:</span> No se detectó automáticamente el RUT de E-Voltage (77.170.063-2). Asegúrate de que la factura esté a nombre de E-Voltage SpA.
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Monto Total</label>
                          <input type="number" value={reviewData.monto_total} onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const applyIva = transactionType === 'Factura' || transactionType === 'Nota de Crédito';
                              setReviewData({...reviewData, monto_total: val, iva: applyIva ? Math.round((val * 19) / 119) : 0});
                            }} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold text-sky-600" />
                        </div>
                        {(transactionType === 'Factura' || transactionType === 'Nota de Crédito') && (
                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">IVA Calculado</label>
                            <input type="number" value={reviewData.iva} onChange={(e) => setReviewData({...reviewData, iva: parseFloat(e.target.value) || 0})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Fecha</label>
                        <input type="date" value={reviewData.fecha_boleta} onChange={(e) => setReviewData({...reviewData, fecha_boleta: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                      </div>

                      {origenFondos === 'Fondos Mixtos' && (
                        <div className="pt-3 border-t border-slate-100 mt-4 bg-amber-50/50 p-4 rounded-xl border border-amber-100 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Desglose Pago Mixto</span>
                            <span className="text-[11px] font-bold text-slate-500">Total: ${parseFloat(reviewData.monto_total || 0).toLocaleString('es-CL')}</span>
                          </div>
                          
                          <div>
                            <label className="block text-xs font-bold text-emerald-700 mb-1 uppercase">1. Monto Caja Principal (Liquidez Real)</label>
                            <input 
                              type="number" 
                              value={montoCaja} 
                              onChange={(e) => setMontoCaja(e.target.value)} 
                              placeholder="Ej: 50000" 
                              className="w-full bg-white border border-emerald-300 rounded-lg px-3 py-2 text-sm font-bold text-emerald-800 outline-none focus:ring-2 focus:ring-emerald-500/20" 
                            />
                          </div>
                          
                          <div>
                            <label className="block text-xs font-bold text-purple-700 mb-1 uppercase">2. Monto Nota de Crédito (Saldo Tienda)</label>
                            <input 
                              type="number" 
                              value={montoNC} 
                              onChange={(e) => setMontoNC(e.target.value)} 
                              placeholder="Ej: 20000" 
                              className="w-full bg-white border border-purple-300 rounded-lg px-3 py-2 text-sm font-bold text-purple-800 outline-none focus:ring-2 focus:ring-purple-500/20" 
                            />
                          </div>

                          {(() => {
                            const valCaja = parseFloat(montoCaja) || 0;
                            const valNC = parseFloat(montoNC) || 0;
                            const totalDoc = parseFloat(reviewData.monto_total) || 0;
                            const suma = valCaja + valNC;
                            const diff = totalDoc - suma;
                            const isValid = Math.abs(diff) <= 0.01 && valCaja > 0 && valNC > 0;

                            if (isValid) {
                              return (
                                <div className="p-2 bg-emerald-100/80 border border-emerald-300 rounded-lg text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                                  <CheckCircle className="h-4 w-4 shrink-0" />
                                  <span>Desglose cuadrado correctamente: ${suma.toLocaleString('es-CL')}</span>
                                </div>
                              );
                            } else {
                              return (
                                <div className="p-2.5 bg-rose-100/80 border border-rose-300 rounded-lg text-rose-700 text-xs font-bold space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                                    <span>Suma actual: ${suma.toLocaleString('es-CL')} de ${totalDoc.toLocaleString('es-CL')}</span>
                                  </div>
                                  <p className="text-[11px] font-medium text-rose-600 pl-5.5">
                                    {diff > 0 ? `Faltan $${diff.toLocaleString('es-CL')} por asignar.` : `Excedido por $${Math.abs(diff).toLocaleString('es-CL')}.`}
                                  </p>
                                </div>
                              );
                            }
                          })()}
                        </div>
                      )}

                      {transactionType === 'Sin Respaldo' && (
                        <div className="pt-2 border-t border-slate-100 mt-4">
                          <label className="block text-xs font-bold text-rose-500 mb-1 uppercase">Clasificación Sin Respaldo (Obligatorio)</label>
                          <select 
                            value={clasificacionSinRespaldo} 
                            onChange={(e) => setClasificacionSinRespaldo(e.target.value)} 
                            className="w-full bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-sm font-bold outline-none"
                          >
                            <option value="" disabled>Seleccione Clasificación...</option>
                            <option value="Viáticos">Viáticos</option>
                            <option value="Bonos por Movilización">Bonos por Movilización</option>
                            <option value="Otros Gastos Operativos">Otros Gastos Operativos</option>
                          </select>
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 mt-4">
                        <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Observaciones {transactionType === 'Sin Respaldo' && <span className="text-rose-500">(Obligatorio)</span>}</label>
                        <textarea 
                          value={descripcion}
                          onChange={(e) => setDescripcion(e.target.value)}
                          placeholder={transactionType === 'Sin Respaldo' ? "Justificación mandatoria para Finanzas..." : "Opcional. Describe el motivo o detalles del gasto..."}
                          rows="2"
                          className={`w-full bg-white border ${transactionType === 'Sin Respaldo' && !descripcion ? 'border-rose-300' : 'border-slate-300'} rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 transition-all text-sm`}
                        ></textarea>
                      </div>

                      {!reviewData.link_drive && (
                        <div className="pt-4 border-t border-slate-100">
                          <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Adjuntar Documento (Opcional)</label>
                          <input 
                            type="file" 
                            accept="image/*,application/pdf"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                setManualFile(e.target.files[0]);
                              } else {
                                setManualFile(null);
                              }
                            }}
                            className="w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 transition-colors"
                          />
                          {manualFile && <p className="text-xs text-sky-600 font-bold mt-2">Archivo listo para subir: {manualFile.name}</p>}
                        </div>
                      )}

                    </div>

                    <button 
                      onClick={handleSaveReceipt}
                      disabled={
                        isSaving || 
                        (transactionType === 'Factura' && !reviewData.rut_proveedor?.trim()) ||
                        (transactionType === 'Nota de Crédito' && (!facturaAsociada.trim() || !numeroNotaCredito.trim())) || 
                        (transactionType === 'Sin Respaldo' && (!clasificacionSinRespaldo || !descripcion.trim())) ||
                        (origenFondos === 'Fondos Mixtos' && (
                          !montoCaja || !montoNC || 
                          Math.abs(((parseFloat(montoCaja) || 0) + (parseFloat(montoNC) || 0)) - (parseFloat(reviewData.monto_total) || 0)) > 0.01
                        ))
                      }
                      className={`mt-8 w-full py-4 rounded-xl font-bold flex items-center justify-center gap-3 text-lg ${
                        isSaving || 
                        (transactionType === 'Factura' && !reviewData.rut_proveedor?.trim()) ||
                        (transactionType === 'Nota de Crédito' && (!facturaAsociada.trim() || !numeroNotaCredito.trim())) || 
                        (transactionType === 'Sin Respaldo' && (!clasificacionSinRespaldo || !descripcion.trim())) ||
                        (origenFondos === 'Fondos Mixtos' && (
                          !montoCaja || !montoNC || 
                          Math.abs(((parseFloat(montoCaja) || 0) + (parseFloat(montoNC) || 0)) - (parseFloat(reviewData.monto_total) || 0)) > 0.01
                        ))
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                        : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm tracking-wide transition-colors'
                      }`}
                    >
                      {isSaving ? (
                        <><RefreshCcw className="h-6 w-6 animate-spin" /> Guardando...</>
                      ) : (
                        <><CheckCircle className="h-6 w-6" /> Aprobar y Guardar</>
                      )}
                    </button>
                    {transactionType === 'Factura' && !reviewData.rut_proveedor?.trim() && (
                      <p className="text-xs text-rose-500 font-bold text-center mt-2 flex items-center justify-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" /> En Facturas, el RUT del Proveedor es obligatorio.
                      </p>
                    )}
                    {error && <div className="mt-4 text-red-500 text-sm font-medium text-center">{error}</div>}
                    <button onClick={resetForm} className="w-full mt-4 py-2 text-slate-400 hover:text-slate-600 text-sm font-medium transition-colors">
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden max-w-lg mx-auto bg-white mt-4">
                <div className="p-8">
                  <div className="text-center mb-6 relative">
                    <button onClick={() => setTransactionType(null)} className="absolute left-0 top-0 p-2 text-slate-400 hover:text-slate-700 bg-slate-50 rounded-full">
                      <ArrowRight className="h-5 w-5 rotate-180" />
                    </button>
                    <h2 className="text-2xl font-bold text-slate-800 mb-1">{transactionType}</h2>
                    <p className="text-slate-500 text-xs uppercase tracking-widest">
                      {['Boleta', 'Factura', 'Nota de Crédito'].includes(transactionType) ? 'Sube el documento para extraer los datos' : 'Adjunta un comprobante (opcional)'}
                    </p>
                  </div>
                  
                  <div className="w-full mb-5">
                    <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Departamento</label>
                    <select 
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all p-3.5 rounded-xl text-sm"
                    >
                      <option value="">-- Selecciona --</option>
                      <option value="Ventas">Ventas</option>
                      <option value="Gerencia">Gerencia</option>
                      <option value="Operaciones">Operaciones</option>
                      <option value="Administración">Administración</option>
                    </select>
                  </div>

                  <div className="w-full mb-6">
                    <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Centro de Costo</label>
                    <input 
                      type="text"
                      value={costCenter}
                      onChange={(e) => setCostCenter(e.target.value.toUpperCase())}
                      placeholder="Ej: OEV-EXT-260008"
                      className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all p-3.5 rounded-xl text-sm uppercase"
                    />
                  </div>

                  {transactionType === 'Nota de Crédito' && (
                    <div className="space-y-4 mb-6">
                      <div className="w-full">
                        <label className="block text-xs font-bold text-purple-600 mb-2 uppercase tracking-wider">N° Nota de Crédito (Obligatorio)</label>
                        <input 
                          type="text"
                          value={numeroNotaCredito}
                          onChange={(e) => setNumeroNotaCredito(e.target.value)}
                          placeholder="Ej: 94070"
                          className="w-full bg-purple-50 border border-purple-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-purple-500/20 text-sm font-bold"
                        />
                      </div>
                      <div className="w-full">
                        <label className="block text-xs font-bold text-purple-600 mb-2 uppercase tracking-wider">N° Factura Asociada (Obligatorio)</label>
                        <input 
                          type="text"
                          value={facturaAsociada}
                          onChange={(e) => setFacturaAsociada(e.target.value)}
                          placeholder="Ej: 123456"
                          className="w-full bg-purple-50 border border-purple-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-purple-500/20 text-sm font-bold"
                        />
                      </div>
                    </div>
                  )}

                  {(transactionType === 'Boleta' || transactionType === 'Factura' || transactionType === 'Sin Respaldo') && (
                    <div className="w-full mb-6">
                      <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">¿Origen del Pago?</label>
                      <select 
                        value={origenFondos}
                        onChange={(e) => setOrigenFondos(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-sm font-semibold text-slate-700"
                      >
                        <option value="" disabled>Selecciona el origen del pago...</option>
                        <option value="Caja Principal">Fondos por Rendir (Cargo a Caja Principal)</option>
                        <option value="Casa Comercial">Nota de Crédito (Cargo a Casa Comercial)</option>
                        <option value="Fondos Mixtos">Fondos Mixtos (Caja + Comercial)</option>
                      </select>
                    </div>
                  )}

                  <label
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDropFile}
                    className={`upload-area w-full h-48 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${isDragging ? 'border-amber-500 bg-amber-50 scale-[1.01]' : file ? 'border-[#38bdf8] bg-sky-50' : 'border-slate-300 hover:bg-slate-50'} ${isProcessing ? 'pulse-animation' : ''}`}
                  >
                    {file ? (
                      <>
                        <CheckCircle className="h-12 w-12 text-[#38bdf8] mb-3" />
                        <span className="text-sm font-medium text-slate-700">{file.name}</span>
                        <span className="text-xs text-slate-400 mt-1">Archivo seleccionado (puedes soltar otro para reemplazar)</span>
                      </>
                    ) : (
                      <>
                        <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                          <Camera className="h-8 w-8 text-slate-400" />
                        </div>
                        <span className="text-sm font-semibold text-slate-600">Arrastra y suelta aquí tu boleta o PDF</span>
                        <span className="text-xs text-slate-400 mt-1">o toca para abrir cámara / carpeta</span>
                      </>
                    )}
                    <input 
                      type="file" 
                      accept="image/*,application/pdf" 
                      capture="environment" 
                      className="hidden" 
                      onChange={handleFileChange}
                    />
                  </label>

                  {!file && (
                     <button onClick={() => {
                        if (!department) {
                          setError("Por favor selecciona un Departamento antes de continuar.");
                          return;
                        }
                        if (!costCenter) {
                          setError("Por favor ingresa un Centro de Costo antes de continuar.");
                          return;
                        }
                        setError(null);
                        setReviewData({
                          id: crypto.randomUUID(),
                          usuario_nombre: user.name,
                          usuario_email: user.email,
                          departamento: department,
                          centro_costo: costCenter,
                          rut_proveedor: '', 
                          fecha_boleta: new Date().toISOString().split('T')[0], 
                          monto_total: 0, 
                          iva: 0, 
                          link_drive: ''
                        });
                     }} 
                     disabled={(['Boleta', 'Factura', 'Sin Respaldo'].includes(transactionType) && !origenFondos) || (transactionType === 'Nota de Crédito' && (!facturaAsociada.trim() || !numeroNotaCredito.trim()))}
                     className={`w-full mt-3 py-2 font-medium text-sm transition-colors ${((['Boleta', 'Factura', 'Sin Respaldo'].includes(transactionType) && !origenFondos) || (transactionType === 'Nota de Crédito' && (!facturaAsociada.trim() || !numeroNotaCredito.trim()))) ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-slate-800'}`}>
                        Continuar sin adjuntar comprobante &rarr;
                     </button>
                  )}

                  <button 
                    onClick={handleUpload}
                    disabled={!file || isProcessing || (transactionType === 'Nota de Crédito' && (!facturaAsociada.trim() || !numeroNotaCredito.trim())) || (['Boleta', 'Factura', 'Sin Respaldo'].includes(transactionType) && !origenFondos)}
                    className={`mt-6 w-full py-4 rounded-xl font-bold flex items-center justify-center gap-3 text-lg ${(!file || (transactionType === 'Nota de Crédito' && (!facturaAsociada.trim() || !numeroNotaCredito.trim())) || (['Boleta', 'Factura', 'Sin Respaldo'].includes(transactionType) && !origenFondos)) ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors shadow-sm font-bold tracking-wide'}`}
                  >
                    {isProcessing ? (
                      <><RefreshCcw className="h-6 w-6 animate-spin" /> Procesando...</>
                    ) : (
                      <><Upload className="h-6 w-6" /> Enviar y Continuar</>
                    )}
                  </button>
                  {error && (
                    <div className="mt-5 w-full p-4 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl text-center font-medium">
                      <div className="flex items-center justify-center gap-2 mb-3">
                        <ShieldAlert className="h-4 w-4" /> {error}
                      </div>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
                        <button
                          onClick={handleUpload}
                          className="px-5 py-2.5 w-full sm:w-auto bg-red-100 hover:bg-red-200 text-red-700 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-2"
                        >
                          <RefreshCcw className="h-4 w-4" /> Reintentar
                        </button>
                        {fallbackData && (
                          <button
                            onClick={() => {
                              setError(null);
                              setReviewData(fallbackData);
                              setFallbackData(null);
                            }}
                            className="px-5 py-2.5 w-full sm:w-auto bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-2"
                          >
                          <Edit2 className="h-4 w-4" /> Ingresar Manualmente
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              )
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden max-w-lg mx-auto bg-white mt-4">
                <div className="bg-gradient-to-br from-[#38bdf8] to-[#0284c7] p-8 flex flex-col items-center text-white relative overflow-hidden">
                  <div className="absolute -right-10 -top-10 opacity-20">
                    <CheckCircle className="h-48 w-48" />
                  </div>
                  <CheckCircle className="h-16 w-16 mb-4 relative z-10" />
                  <h2 className="text-3xl font-bold mb-2 relative z-10">¡Éxito!</h2>
                  <p className="text-sky-100 font-medium relative z-10 text-center">Transacción registrada en el sistema.</p>
                </div>
                
                <div className="p-8">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-100 pb-2">Resumen de Transacción</h3>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="h-10 w-10 rounded-lg bg-white shadow-sm flex items-center justify-center">
                        <FileText className="h-5 w-5 text-slate-400" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Tipo</p>
                        <p className="text-sm font-semibold text-slate-800">{transactionType}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 p-5 bg-sky-50 rounded-xl border border-sky-100">
                      <div className="h-12 w-12 rounded-lg bg-white shadow-sm flex items-center justify-center">
                        <DollarSign className="h-6 w-6 text-[#38bdf8]" />
                      </div>
                      <div>
                        <p className="text-[10px] text-sky-600 font-bold uppercase tracking-wider">Monto Total</p>
                        <p className="text-3xl font-bold text-[#0284c7]">${result.monto_total?.toLocaleString('es-CL')}</p>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={resetForm}
                    className="mt-8 w-full py-4 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-bold transition-all flex items-center justify-center gap-2 border border-slate-200"
                  >
                    Registrar otra transacción <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <button 
                    onClick={resetAll}
                    className="mt-3 w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <CheckCircle className="h-4 w-4" /> Volver al Inicio
                  </button>
                </div>
              </div>
            )
          ) : (
            /* TAB HISTORY OR ADMIN CRM */
            <div className="space-y-6">
              
              {/* Dashboard Stats */}
              {activeTab === 'admin' ? (
                <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm bg-white p-6 col-span-1 md:col-span-2 relative overflow-hidden group">
                    <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
                      <DollarSign className="h-40 w-40 text-[#38bdf8]" />
                    </div>
                    <div className="flex items-center gap-4 mb-4 relative z-10">
                      <div className="h-12 w-12 bg-sky-50 border border-sky-100 text-[#38bdf8] rounded-xl flex items-center justify-center shadow-sm">
                        <DollarSign className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Inversión Global</p>
                        <p className="text-slate-500 text-xs">Total Empresa</p>
                      </div>
                    </div>
                    <p className="text-5xl font-black text-slate-800 relative z-10 tracking-tight">${totalSpent.toLocaleString('es-CL')}</p>
                    <div className="flex flex-wrap gap-4 mt-3 relative z-10">
                      <p className="text-sm text-sky-600 font-medium flex items-center gap-2">
                        <FileText className="h-4 w-4" /> {totalInvoices} documentos
                      </p>
                      <p className="text-sm text-emerald-600 font-medium flex items-center gap-2">
                        <DollarSign className="h-4 w-4" /> IVA Acum: ${ivaAcumulado.toLocaleString('es-CL')}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm bg-white p-6 flex flex-col justify-between">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-8 w-8 bg-slate-100 rounded-lg flex items-center justify-center"><Building2 className="h-4 w-4 text-slate-500" /></div>
                      <h3 className="font-bold text-slate-700 text-sm">Por Departamento</h3>
                    </div>
                    <div className="space-y-4">
                      {expensesByDept.slice(0,3).map(([dept, amount]) => (
                        <div key={dept}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="font-medium text-slate-500">{dept}</span>
                            <span className="font-bold text-slate-800">${amount.toLocaleString('es-CL')}</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-[#38bdf8] h-1.5 rounded-full" style={{width: `${Math.max(5, (amount/totalSpent)*100)}%`}}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm bg-white p-6 flex flex-col justify-between">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-8 w-8 bg-slate-100 rounded-lg flex items-center justify-center"><Users className="h-4 w-4 text-slate-500" /></div>
                      <h3 className="font-bold text-slate-700 text-sm">Top Usuarios</h3>
                    </div>
                    <div className="space-y-4">
                      {expensesByUser.slice(0, 3).map(([usr, amount]) => (
                        <div key={usr}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="font-medium text-slate-500 truncate pr-2">{usr.split(' ')[0]}</span>
                            <span className="font-bold text-slate-800">${amount.toLocaleString('es-CL')}</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-[#0ea5e9] h-1.5 rounded-full" style={{width: `${Math.max(5, (amount/totalSpent)*100)}%`}}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Cost Center Stats - Admin */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-8 w-8 bg-amber-50 rounded-lg flex items-center justify-center"><Hash className="h-4 w-4 text-amber-500" /></div>
                    <h3 className="font-bold text-slate-700 text-sm">Gasto por Centro de Costo</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {expensesByCostCenter.map(([cc, amount]) => (
                      <div key={cc} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="text-xs font-bold text-slate-600 truncate pr-2">{cc}</span>
                        <span className="text-xs font-bold text-amber-600 whitespace-nowrap">${amount.toLocaleString('es-CL')}</span>
                      </div>
                    ))}
                    {expensesByCostCenter.length === 0 && (
                      <p className="text-xs text-slate-400 col-span-full">Sin datos de centros de costo.</p>
                    )}
                  </div>
                </div>
                </>
              ) : (
                /* 5 MÁSCARAS KPI OPERATIVAS DEALFLOW v3.0 (KAME ERP + CERO DOBLE CONTEO) */
                <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">

                  {/* MÁSCARA 1 (TARJETA MADRE): FONDOS POR RENDIR GLOBAL */}
                  <div className="bg-[#0f172a] text-white rounded-2xl border border-slate-800 shadow-md p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-black text-sky-400 uppercase tracking-widest">1. Fondos por Rendir Global</span>
                        <Wallet className="h-4 w-4 text-sky-400 shrink-0" />
                      </div>
                      <p className={`text-2xl font-black tracking-tight ${finanzas.saldoPorRendir < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        ${finanzas.saldoPorRendir.toLocaleString('es-CL')}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {finanzas.saldoPorRendir < 0 ? 'Saldo a favor del usuario (Caja + Sin Resp. Pend.)' : 'Saldo disponible en efectivo'}
                      </p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-800 space-y-2 text-[11px]">
                      <div className="flex justify-between text-slate-300">
                        <span>Recibidos:</span>
                        <span className="font-bold text-white">${finanzas.totalAsignadoCaja.toLocaleString('es-CL')}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Desembolso Total:</span>
                        <span className="font-bold text-sky-300">${finanzas.totalDesembolsadoGlobal.toLocaleString('es-CL')}</span>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-bold mb-1 gap-1">
                          <span className="text-emerald-400">Aprob: ${finanzas.gastosAprobadosCaja.toLocaleString('es-CL')} ({finanzas.pctAvanceCaja}%)</span>
                        </div>
                        <div className="flex justify-between text-[10px] font-bold mb-1 gap-1">
                          <span className="text-amber-400">Pend: ${finanzas.pendienteGlobal.toLocaleString('es-CL')} ({100 - finanzas.pctAvanceCaja}%)</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden flex">
                          <div className="bg-emerald-400 h-full" style={{ width: `${finanzas.pctAvanceCaja}%` }} />
                          <div className="bg-amber-400 h-full" style={{ width: `${100 - finanzas.pctAvanceCaja}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* MÁSCARA 2: FONDO CAJA PRINCIPAL (KAME ERP) */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider">2. Fondo Caja Principal</span>
                        <FileText className="h-4 w-4 text-sky-500 shrink-0" />
                      </div>
                      <p className="text-2xl font-black text-slate-900 tracking-tight">
                        ${finanzas.totalGastadoCaja.toLocaleString('es-CL')}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Facturas y Boletas (KAME ERP)</p>
                    </div>
                    <div className="space-y-1.5 mt-3 pt-3 border-t border-slate-100 text-[11px]">
                      <div className="flex justify-between px-2.5 py-1.5 bg-emerald-50 border border-emerald-200/70 rounded-lg">
                        <span className="font-bold text-emerald-800">Aprobado</span>
                        <span className="font-black text-emerald-900">${finanzas.gastosAprobadosCaja.toLocaleString('es-CL')}</span>
                      </div>
                      <div className="flex justify-between px-2.5 py-1.5 bg-amber-50 border border-amber-200/70 rounded-lg">
                        <span className="font-bold text-amber-800">Pendiente</span>
                        <span className="font-black text-amber-900">${finanzas.pendienteAprobacionCaja.toLocaleString('es-CL')}</span>
                      </div>
                    </div>
                  </div>

                  {/* MÁSCARA 3: CASA COMERCIAL (BILLETERA VIRTUAL POR PROVEEDOR) */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-black text-sky-700 uppercase tracking-wider">3. Casa Comercial</span>
                        <CreditCard className="h-4 w-4 text-sky-600 shrink-0" />
                      </div>
                      <p className={`text-2xl font-black tracking-tight ${finanzas.saldoEnCasaComercial < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                        ${finanzas.saldoEnCasaComercial.toLocaleString('es-CL')}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Aprobado: ${finanzas.totalCasaComercial.toLocaleString('es-CL')}
                      </p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 max-h-24 overflow-y-auto text-[11px]">
                      {finanzas.casaComercialByVendor.length > 0 ? (
                        finanzas.casaComercialByVendor.slice(0, 4).map(([rut, saldo]) => {
                          const provName = getProviderDisplayName(rut);
                          return (
                          <div key={rut} className="flex justify-between items-center px-2 py-1 bg-sky-50/70 border border-sky-100 rounded-lg">
                            <span className="text-[10px] text-slate-700 truncate pr-2 font-semibold" title={rut}>
                              {provName ? `${provName} (${rut})` : rut}
                            </span>
                            <span className={`font-black whitespace-nowrap ${saldo < 0 ? 'text-rose-600' : 'text-sky-800'}`}>
                              ${Math.round(saldo).toLocaleString('es-CL')}
                            </span>
                          </div>
                          );
                        })
                      ) : (
                        <div className="px-2.5 py-1.5 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-700 font-bold text-center">
                          Billetera cuadrada ($0)
                        </div>
                      )}
                    </div>
                  </div>

                  {/* MÁSCARA 4: A LIQUIDACIÓN DE SUELDO */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">4. A Liquidación Sueldo</span>
                        <Receipt className="h-4 w-4 text-emerald-600 shrink-0" />
                      </div>
                      <p className="text-2xl font-black text-slate-900 tracking-tight">
                        ${finanzas.liquidacionPorPagar.toLocaleString('es-CL')}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Por Pagar · Pagado: ${finanzas.liquidacionPagado.toLocaleString('es-CL')}
                      </p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 max-h-24 overflow-y-auto text-[10px]">
                      {finanzas.liquidacionItems.length > 0 ? (
                        finanzas.liquidacionItems.slice(0, 3).map(item => (
                          <div key={item.id} className="flex items-center justify-between gap-1 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg">
                            <div className="truncate">
                              <span className="font-bold text-slate-700">{item._mesLiq}</span>
                              <span className={`ml-1.5 px-1.5 py-0.5 rounded font-black text-[9px] ${item._estadoLiq === 'PAGADO' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                                {item._estadoLiq}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="font-black text-slate-800">${parseInt(item.monto_total || 0).toLocaleString('es-CL')}</span>
                              {isApprover && item._estadoLiq !== 'PAGADO' && (
                                <button
                                  onClick={() => handleResolveSinRespaldo(item, 'marcar_pagado')}
                                  className="px-1.5 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[9px] font-bold"
                                  title="Marcar pagado en liquidación"
                                >
                                  ✓
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-slate-400 text-center py-1">Sin montos asignados a nómina</p>
                      )}
                    </div>
                  </div>

                  {/* MÁSCARA 5 (ÁMBAR PASTEL): FONDOS SIN RESPALDO — FILTRO RÁPIDO PARA GERENCIA */}
                  <button
                    type="button"
                    onClick={() => setFilterTipo(filterTipo === 'Sin Respaldo' ? '' : 'Sin Respaldo')}
                    className={`text-left bg-amber-50/80 hover:bg-amber-100/80 rounded-2xl border shadow-sm p-5 flex flex-col justify-between transition-all ${filterTipo === 'Sin Respaldo' ? 'border-amber-500 ring-2 ring-amber-400/40' : 'border-amber-200'}`}
                    title="Clic para filtrar los gastos Sin Respaldo en la tabla inferior"
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-black text-amber-900 uppercase tracking-wider">5. Sin Respaldo (Gerencia)</span>
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      </div>
                      <p className="text-2xl font-black text-amber-950 tracking-tight">
                        ${finanzas.fondosSinRespaldoPendiente.toLocaleString('es-CL')}
                      </p>
                      <p className="text-[10px] text-amber-800 font-semibold mt-0.5">
                        {finanzas.sinRespaldoPendienteItems.length} pendiente(s) de definición
                      </p>
                    </div>
                    <div className="w-full mt-3 pt-3 border-t border-amber-200/80 text-[10px] space-y-1">
                      <div className="flex items-center justify-between text-amber-900 font-bold">
                        <span>{filterTipo === 'Sin Respaldo' ? 'Filtro activo en tabla' : 'Clic para filtrar en tabla'}</span>
                        <span>{filterTipo === 'Sin Respaldo' ? '✕ Quitar' : '→ Ver filas'}</span>
                      </div>
                      <p className="text-[9px] text-amber-700 leading-tight">
                        Resuelve por fila: <strong>+ Boleta Manual</strong> o <strong>A Liquidación</strong>.
                      </p>
                    </div>
                  </button>
                </div>

                {/* Cost Center Stats - History */}
                {expensesByCostCenter.length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-8 w-8 bg-amber-50 rounded-lg flex items-center justify-center"><Hash className="h-4 w-4 text-amber-500" /></div>
                      <h3 className="font-bold text-slate-700 text-sm">Mi Gasto por Centro de Costo</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {expensesByCostCenter.map(([cc, amount]) => (
                        <div key={cc} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <span className="text-xs font-bold text-slate-600 truncate pr-2">{cc}</span>
                          <span className="text-xs font-bold text-amber-600 whitespace-nowrap">${amount.toLocaleString('es-CL')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                </>
              )}

              {/* History Table & Donut Section */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                
                {/* Table Container (3 Cols on Desktop) */}
                <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  
                  {/* Top Bar with Search, Legend & Filters */}
                  <div className="p-6 border-b border-slate-100 bg-slate-50/50 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3">
                          {activeTab === 'admin' ? <><ShieldAlert className="h-5 w-5 text-[#0ea5e9]"/> Auditoría Global</> : <><History className="h-5 w-5 text-slate-400"/> Historial de Rendiciones</>}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-semibold text-slate-500">
                          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-orange-200 border border-orange-400"></span> Factura con NC</span>
                          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-sky-200 border border-sky-400"></span> Nota de Crédito</span>
                          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-white border border-slate-300"></span> Ordinario (origen en RESP.)</span>
                        </div>
                      </div>
                      <div className="w-full md:w-72">
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Buscar por folio, RUT, proveedor, monto..."
                          className="w-full h-[40px] px-3.5 bg-white border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                        />
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
                      {activeTab === 'admin' && (
                        <HoverDropdown 
                          label="Usuario"
                          value={filterUser}
                          onChange={setFilterUser}
                          options={[{value: '', label: 'Todos'}, ...uniqueUsers.map(u => ({value: u, label: u.split(' ')[0]}))]}
                        />
                      )}
                      <HoverDropdown 
                        label="Departamento"
                        value={filterDept}
                        onChange={setFilterDept}
                        options={[
                          {value: '', label: 'Todos'}, 
                          {value: 'Ventas', label: 'Ventas'},
                          {value: 'Gerencia', label: 'Gerencia'},
                          {value: 'Operaciones', label: 'Operaciones'},
                          {value: 'Administración', label: 'Administración'}
                        ]}
                      />
                      <HoverDropdown 
                        label="Centro Costo"
                        value={filterCostCenter}
                        onChange={setFilterCostCenter}
                        className=""
                        options={[{value: '', label: 'Todos'}, ...uniqueCostCenters.map(cc => ({value: cc, label: cc}))]}
                      />
                      <HoverDropdown 
                        label="Estado"
                        value={filterEstado}
                        onChange={setFilterEstado}
                        options={[{value: '', label: 'Todos'}, ...uniqueEstados.map(e => ({value: e, label: e}))]}
                      />
                      <HoverDropdown 
                        label="Tipo"
                        value={filterTipo}
                        onChange={setFilterTipo}
                        options={[{value: '', label: 'Todos'}, ...uniqueTipos.map(t => ({value: t, label: t}))]}
                      />
                      <div className="flex items-end gap-2">
                        <button 
                          onClick={fetchHistory} 
                          className="h-[42px] px-4 bg-white border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-slate-500/20 focus:border-slate-500 hover:bg-slate-50 transition-colors flex items-center justify-center"
                          title="Actualizar"
                        >
                          <RefreshCcw className={`h-4 w-4 text-slate-500 ${loadingHistory ? 'animate-spin' : ''}`} />
                        </button>
                        <button 
                          onClick={handleExport}
                          disabled={isExporting}
                          className="h-[42px] px-4 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg outline-none hover:bg-emerald-100 transition-colors flex items-center justify-center gap-2 font-bold text-sm shadow-sm whitespace-nowrap"
                          title="Sincronizar datos actuales a Kame ERP / Google Sheets"
                        >
                          {isExporting ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <HardDriveDownload className="h-4 w-4" />}
                          <span className="hidden sm:inline">Sincronizar Cambios</span>
                        </button>
                        <a 
                          href="https://docs.google.com/spreadsheets/d/13uq1ouzbLlc1efCPaaFpqIxVM_x4e8a93KyVdbEPwUo/edit"
                          target="_blank"
                          rel="noreferrer"
                          className="h-[42px] px-4 bg-sky-50 text-sky-600 border border-sky-200 rounded-lg outline-none hover:bg-sky-100 transition-colors flex items-center justify-center gap-2 font-bold text-sm shadow-sm whitespace-nowrap"
                          title="Abrir Google Sheets en una nueva pestaña"
                        >
                          <FileText className="h-4 w-4" />
                          <span className="hidden sm:inline">Ver Planilla</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Table Content */}
                  <div className="p-0 overflow-x-auto">
                    {loadingHistory ? (
                      <div className="p-20 text-center flex flex-col items-center">
                        <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                          <RefreshCcw className="h-8 w-8 animate-spin text-[#38bdf8]" />
                        </div>
                        <p className="font-semibold text-slate-600 tracking-wide">Sincronizando datos...</p>
                      </div>
                    ) : filteredExpenses.length === 0 ? (
                      <div className="p-20 text-center flex flex-col items-center">
                        <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                          <FileText className="h-10 w-10 text-slate-300" />
                        </div>
                        <p className="font-semibold text-slate-600">No hay gastos para mostrar.</p>
                        <p className="text-sm text-slate-400 mt-1">Intenta cambiar los filtros o sube una nueva boleta.</p>
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                            <th className="p-4 text-xs font-bold uppercase tracking-wider">Transacción / Fecha</th>
                            {activeTab === 'admin' && <th className="p-4 text-xs font-bold uppercase tracking-wider">Usuario / Depto</th>}
                            <th className="p-4 text-xs font-bold uppercase tracking-wider">N° Doc. / Referencia</th>
                            <th className="p-4 text-xs font-bold uppercase tracking-wider">Proveedor / Proyecto</th>
                            <th className="p-4 text-xs font-bold uppercase tracking-wider text-center">Estado</th>
                            <th className="p-4 text-xs font-bold uppercase tracking-wider text-right">Monto</th>
                            <th className="p-4 text-xs font-bold uppercase tracking-wider text-center">Resp.</th>
                            <th className="p-4 text-xs font-bold uppercase tracking-wider text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredExpenses.map((exp) => {
                            const normDoc = String(exp.factura_asociada || '').replace(/\s+/g, '').replace(/^0+/, '').toUpperCase();
                            const isNC = exp.tipo_transaccion === 'Nota de Crédito';
                            const isIngreso = exp.tipo_transaccion === 'Ingreso de Dinero' || exp.tipo_transaccion === 'Saldo Inicial';
                            const isSinResp = exp.tipo_transaccion === 'Sin Respaldo' || exp.tipo_transaccion === 'Gasto Sin Respaldo' || exp.origen_fondos === 'Cuentas por Recuperar';
                            const linkedNCs = (!isNC && normDoc) ? (finanzas.ncsByInvoice[normDoc] || []) : [];
                            const linkedOriginInv = (isNC && normDoc) ? finanzas.invoicesByDoc[normDoc] : null;
                            const hasLinkedNC = exp.tipo_transaccion === 'Factura' && linkedNCs.length > 0;
                            const ncFolio = isNC ? extractNcFolio(exp.descripcion) : null;
                            const totalLinkedNC = linkedNCs.reduce((acc, item) => acc + (item.monto || 0), 0);
                            const saldoVigenteSii = hasLinkedNC ? Math.max(0, (parseFloat(exp.monto_total) || 0) - totalLinkedNC) : null;
                            const rowBgClass = isNC
                              ? 'bg-sky-50/70 hover:bg-sky-100/60'
                              : hasLinkedNC
                              ? 'bg-orange-50/70 hover:bg-orange-100/60'
                              : 'bg-white hover:bg-slate-50/60';
                            const originLabel = isIngreso
                              ? (exp.tipo_transaccion === 'Saldo Inicial' ? 'Saldo Inicial' : 'Ingreso Bancario')
                              : isNC
                              ? 'Casa Comercial'
                              : isSinResp
                              ? 'Sin Respaldo'
                              : (exp.origen_fondos || 'Caja Principal');
                            const respBadgeClass = (isNC || exp.origen_fondos === 'Casa Comercial')
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : exp.origen_fondos === 'Fondos Mixtos'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : isSinResp
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                            return (
                            <tr key={exp.id} className={`group transition-colors ${rowBgClass}`}>
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <div className="h-9 w-9 rounded-lg bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                                    <FileText className="h-4.5 w-4.5" />
                                  </div>
                                  <div>
                                    <p className="text-xs font-bold text-slate-800">
                                      {exp.tipo_transaccion || 'Boleta'}
                                      {exp.descripcion && <span className="text-slate-500 font-normal ml-1.5">— {exp.descripcion}</span>}
                                    </p>
                                    <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 font-medium">
                                      <Calendar className="h-3 w-3" /> {exp.fecha_boleta || exp.fecha_captura?.substring(0,10)}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              {activeTab === 'admin' && (
                                <td className="p-4">
                                  <p className="text-sm font-semibold text-slate-800">{exp.usuario_nombre}</p>
                                  <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">{exp.departamento}</p>
                                </td>
                              )}
                              <td className="p-4">
                                <div className="flex flex-col gap-1 items-start">
                                  {ncFolio && (
                                    <span className="text-[11px] font-mono font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded">
                                      NC N° {ncFolio}
                                    </span>
                                  )}
                                  <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                                    {exp.factura_asociada ? (isNC ? `Ref. Fact: ${exp.factura_asociada}` : `N° Doc: ${exp.factura_asociada}`) : '-'}
                                  </span>
                                  {hasLinkedNC && (
                                    <>
                                      <span className="text-[10px] font-bold text-orange-800 bg-orange-100 px-1.5 py-0.5 rounded">
                                        Con {linkedNCs.map(n => n.folio ? `NC ${n.folio}` : 'NC').join(', ')}
                                      </span>
                                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                                        Vigente: ${Math.round(saldoVigenteSii).toLocaleString('es-CL')}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <p className="text-sm font-semibold text-slate-700">{exp.rut_proveedor || '-'}</p>
                                <p className="text-xs text-slate-400 mt-0.5">{getProviderDisplayName(exp.rut_proveedor) ? `${getProviderDisplayName(exp.rut_proveedor)} · ${exp.centro_costo}` : exp.centro_costo}</p>
                              </td>
                              <td className="p-4 text-center">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  (exp.estado === 'Aprobado' || exp.estado === 'Aprobada') ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                                  (exp.estado === 'Rechazado' || exp.estado === 'Rechazada') ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                                  (exp.estado === 'Anulado' || exp.estado === 'Anulada') ? 'bg-slate-100 text-slate-600 border border-slate-300' :
                                  'bg-amber-100 text-amber-800 border border-amber-200'
                                }`}>
                                  {exp.estado || 'Pendiente de Revisión'}
                                </span>
                              </td>
                              <td className="p-4 text-sm font-black text-slate-900 text-right">
                                <div>${parseInt(exp.monto_total || 0).toLocaleString('es-CL')}</div>
                                {exp.origen_fondos === 'Fondos Mixtos' && (
                                  <div className="text-[10px] font-semibold text-purple-700 mt-0.5 whitespace-nowrap">
                                    Caja: ${parseInt(exp.monto_caja || 0).toLocaleString('es-CL')} · Casa Com.: ${parseInt(exp.monto_nc || 0).toLocaleString('es-CL')}
                                  </div>
                                )}
                              </td>
                              <td className="p-4 text-center">
                                <div className="flex flex-col items-center gap-1">
                                  <div className="flex items-center justify-center gap-1 flex-wrap">
                                    {exp.link_drive ? (
                                      <a href={exp.link_drive} target="_blank" rel="noreferrer" className={`inline-flex p-1.5 rounded-lg transition-all border ${respBadgeClass}`} title={`Ver Respaldo Principal (${originLabel})`}>
                                        <FileText className="h-4 w-4" />
                                      </a>
                                    ) : (
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${respBadgeClass}`}>Sin arch.</span>
                                    )}
                                    {linkedNCs.filter(n => n.link_drive).map((ncItem, idx) => (
                                      <a key={ncItem.id || idx} href={ncItem.link_drive} target="_blank" rel="noreferrer" className="inline-flex p-1.5 rounded-lg transition-all border bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100" title={`Ver ${ncItem.folio ? `NC ${ncItem.folio}` : 'Nota de Crédito asociada'}`}>
                                        <CreditCard className="h-3.5 w-3.5" />
                                      </a>
                                    ))}
                                    {linkedOriginInv?.link_drive && (
                                      <a href={linkedOriginInv.link_drive} target="_blank" rel="noreferrer" className="inline-flex p-1.5 rounded-lg transition-all border bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100" title={`Ver Factura Origen ${linkedOriginInv.doc}`}>
                                        <FileText className="h-3.5 w-3.5" />
                                      </a>
                                    )}
                                  </div>
                                  <span className="text-[9px] font-bold text-slate-500 truncate max-w-[92px]">{originLabel}</span>
                                </div>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                  {isApprover && isSinResp && isPendingStatus(exp.estado) && (
                                    <>
                                      <button onClick={() => handleResolveSinRespaldo(exp, 'boleta_manual')} className="px-2 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded text-[10px] font-bold whitespace-nowrap" title="Pasar a Caja Principal como Boleta Manual">
                                        + Boleta
                                      </button>
                                      <button onClick={() => handleResolveSinRespaldo(exp, 'liquidacion')} className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold whitespace-nowrap" title="Asignar a Liquidación de Sueldo">
                                        A Liq.
                                      </button>
                                    </>
                                  )}
                                  {isApprover && (exp.estado === 'Pendiente' || exp.estado === 'Pendiente de Revisión') && (
                                    <>
                                      <button onClick={() => handleUpdateStatus(exp.id, 'Aprobado')} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" title="Aprobar Rendición">
                                        <CheckCircle className="h-4 w-4" />
                                      </button>
                                      <button onClick={() => handleUpdateStatus(exp.id, 'Rechazado')} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-all" title="Rechazar Rendición">
                                        <X className="h-4 w-4" />
                                      </button>
                                    </>
                                  )}
                                  {isApprover && exp.estado !== 'Anulado' && exp.estado !== 'Anulada' && (
                                    <button 
                                      onClick={() => handleUpdateStatus(exp.id, 'Anulado')} 
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all" 
                                      title="Anular Transacción"
                                    >
                                      <Ban className="h-5 w-5" />
                                    </button>
                                  )}
                                  <button 
                                    onClick={() => startEdit(exp)}
                                    className="p-1.5 text-slate-400 hover:text-[#38bdf8] hover:bg-sky-50 rounded-lg transition-all"
                                    title="Editar Gasto"
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </button>
                                  {isApprover && (
                                    <button 
                                      onClick={() => handleDelete(exp.id)}
                                      className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                                      title="Eliminar Gasto"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Table Footer with Monto Total */}
                  <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 text-sm">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-xs">Monto Total</span>
                    <span className="font-black text-slate-900 text-base sm:text-lg">
                      ${finanzas.totalMontoFiltered.toLocaleString('es-CL')}
                    </span>
                  </div>
                </div>

                {/* Right Column: Donut Chart & Complete Color Legend */}
                <div className="lg:col-span-1 space-y-4">
                  <StatusDonutChart 
                    pending={finanzas.countPendiente} 
                    approved={finanzas.countAprobado} 
                    rejected={finanzas.countRechazado} 
                    voided={finanzas.countAnulado} 
                  />
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-[11px]">
                    <p className="font-black text-slate-700 uppercase tracking-wider text-[10px]">Leyenda de Colores</p>
                    <div className="space-y-1.5">
                      <p className="font-bold text-slate-500 text-[10px] uppercase">Filas de Tabla</p>
                      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-orange-100 border border-orange-300 shrink-0"></span><span>Factura con NC asociada</span></div>
                      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-sky-100 border border-sky-300 shrink-0"></span><span>Nota de Crédito (NC)</span></div>
                      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-white border border-slate-300 shrink-0"></span><span>Documento ordinario</span></div>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                      <p className="font-bold text-slate-500 text-[10px] uppercase">Origen en Celda RESP.</p>
                      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 shrink-0"></span><span>Caja Principal / Ingreso</span></div>
                      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-sky-100 border border-sky-300 shrink-0"></span><span>Casa Comercial (NC)</span></div>
                      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-purple-100 border border-purple-300 shrink-0"></span><span>Fondos Mixtos</span></div>
                      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-100 border border-amber-300 shrink-0"></span><span>Sin Respaldo</span></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Edit Modal */}
              {editingExpense && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl transform transition-all">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <h3 className="font-bold text-slate-800 flex items-center gap-2 text-lg"><Edit2 className="h-5 w-5 text-[#38bdf8]" /> Corregir Gasto</h3>
                      <button onClick={() => setEditingExpense(null)} className="p-1.5 hover:bg-slate-200 rounded-full text-slate-400 transition-colors"><X className="h-5 w-5" /></button>
                    </div>
                    <div className="p-6 space-y-4 overflow-y-auto">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Tipo Documento</label>
                          <select
                            value={editForm.tipo_transaccion || 'Boleta'}
                            onChange={e => setEditForm({...editForm, tipo_transaccion: e.target.value})}
                            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-sm font-semibold text-slate-800"
                          >
                            <option value="Boleta">Boleta</option>
                            <option value="Factura">Factura</option>
                            <option value="Sin Respaldo">Sin Respaldo</option>
                            <option value="Nota de Crédito">Nota de Crédito</option>
                            <option value="Ingreso de Dinero">Ingreso de Dinero</option>
                            <option value="Saldo Inicial">Saldo Inicial</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">N° Documento</label>
                          <input type="text" value={editForm.factura_asociada || ''} onChange={e => setEditForm({...editForm, factura_asociada: e.target.value})} placeholder="Opcional" className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-sm" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Centro de Costo</label>
                        <input type="text" value={editForm.centro_costo || ''} onChange={e => setEditForm({...editForm, centro_costo: e.target.value.toUpperCase()})} className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all uppercase text-sm" />
                      </div>
                      {editForm.tipo_transaccion === 'Factura' && !editForm.rut_proveedor?.trim() && (
                        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2.5 text-amber-900 text-xs">
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold">Factura sin RUT de proveedor:</span> la base de datos exige un <strong>RUT Proveedor</strong> para guardar o aprobar una Factura. Ingrésalo abajo o cambia <strong>Tipo Documento</strong> a <em>Boleta</em> o <em>Sin Respaldo</em>.
                          </div>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">RUT Proveedor</label>
                          <input type="text" value={editForm.rut_proveedor || ''} onChange={e => setEditForm({...editForm, rut_proveedor: e.target.value})} placeholder={editForm.tipo_transaccion === 'Factura' ? 'Obligatorio para Factura' : 'Opcional'} className={`w-full bg-white border ${editForm.tipo_transaccion === 'Factura' && !editForm.rut_proveedor?.trim() ? 'border-amber-400' : 'border-slate-300'} rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-sm`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Fecha Boleta</label>
                          <input type="text" value={editForm.fecha_boleta || ''} onChange={e => setEditForm({...editForm, fecha_boleta: e.target.value})} className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all text-sm" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Monto Total ($)</label>
                        <input type="number" value={editForm.monto_total ?? 0} onChange={e => setEditForm({...editForm, monto_total: parseFloat(e.target.value) || 0})} className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-bold text-lg text-[#0284c7]" />
                      </div>

                      {editForm.origen_fondos === 'Fondos Mixtos' && (
                        <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
                          <span className="text-xs font-bold text-slate-700 uppercase">Desglose Pago Mixto</span>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-emerald-700 mb-1 uppercase">Monto Caja</label>
                              <input 
                                type="number" 
                                value={editForm.monto_caja} 
                                onChange={e => setEditForm({...editForm, monto_caja: parseFloat(e.target.value) || 0})}
                                className="w-full bg-white border border-emerald-300 rounded-lg px-3 py-2 text-sm font-bold text-emerald-800"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-purple-700 mb-1 uppercase">Monto NC</label>
                              <input 
                                type="number" 
                                value={editForm.monto_nc} 
                                onChange={e => setEditForm({...editForm, monto_nc: parseFloat(e.target.value) || 0})}
                                className="w-full bg-white border border-purple-300 rounded-lg px-3 py-2 text-sm font-bold text-purple-800"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Estado</label>
                          {!isApprover && <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Solo Lectura (Gerencia/Finanzas)</span>}
                        </div>
                        <select 
                          value={editForm.estado} 
                          onChange={e => setEditForm({...editForm, estado: e.target.value})} 
                          disabled={!isApprover}
                          className={`w-full bg-white border border-slate-300 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all p-3 rounded-xl font-bold ${!isApprover ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200' : 'text-slate-800'}`}
                        >
                          <option value="Pendiente de Revisión">Pendiente de Revisión</option>
                          <option value="Aprobado">Aprobado</option>
                          <option value="Rechazado">Rechazado</option>
                          <option value="Anulado">Anulado</option>
                        </select>
                      </div>

                      {/* Documento de Respaldo Section */}
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Documento de Respaldo
                          </label>
                          {editingExpense.link_drive ? (
                            <a 
                              href={editingExpense.link_drive} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-xs font-bold text-sky-600 hover:text-sky-700 underline flex items-center gap-1"
                            >
                              <FileText className="h-3.5 w-3.5" /> Ver actual
                            </a>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              Sin documento previo
                            </span>
                          )}
                        </div>

                        <input 
                          type="file" 
                          accept="image/*,application/pdf"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setEditFile(e.target.files[0]);
                            } else {
                              setEditFile(null);
                            }
                          }}
                          className="w-full text-xs text-slate-500 file:mr-3 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 transition-colors cursor-pointer border border-slate-200 rounded-xl p-1 bg-slate-50/50"
                        />
                        {editFile && (
                          <p className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                            <CheckCircle className="h-4 w-4 shrink-0" /> Archivo listo para subir: {editFile.name}
                          </p>
                        )}
                      </div>

                      <div className="pt-6 flex gap-3">
                        <button 
                          onClick={handleEditSubmit} 
                          disabled={isUpdating}
                          className={`bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors shadow-sm font-bold tracking-wide flex-1 py-3.5 rounded-xl text-lg flex justify-center items-center gap-2 ${isUpdating ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                          {isUpdating ? (
                            <><RefreshCcw className="h-5 w-5 animate-spin" /> Subiendo y Guardando...</>
                          ) : (
                            'Guardar Cambios'
                          )}
                        </button>
                        {isApprover && (
                          <button 
                            onClick={() => {
                              if (window.confirm("¿Estás seguro de anular esta transacción?")) {
                                setEditForm({...editForm, estado: 'Anulado'});
                              }
                            }} 
                            className="bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors font-bold tracking-wide px-4 py-3.5 rounded-xl flex justify-center items-center gap-2"
                            title="Anular Gasto"
                          >
                            <Ban className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

      {/* Global Dialog Modal */}
      {dialog.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                {dialog.type === 'error' ? (
                  <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                  </div>
                ) : dialog.type === 'success' ? (
                  <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                  </div>
                ) : (
                  <div className="h-10 w-10 rounded-full bg-sky-100 flex items-center justify-center shrink-0">
                    <HelpCircle className="h-5 w-5 text-sky-600" />
                  </div>
                )}
                <h3 className="font-bold text-slate-800 text-lg">{dialog.title}</h3>
              </div>
              <p className="text-slate-600 text-[13px] whitespace-pre-line leading-relaxed">{dialog.message}</p>
            </div>
            <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100">
              {dialog.type === 'confirm' && (
                <button 
                  onClick={() => setDialog({ ...dialog, isOpen: false })}
                  className="px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-200 bg-slate-200/50 rounded-lg transition-colors outline-none"
                >
                  Cancelar
                </button>
              )}
              <button 
                onClick={() => {
                  if (dialog.onConfirm) dialog.onConfirm();
                  else setDialog({ ...dialog, isOpen: false });
                }}
                className={`px-4 py-2 text-sm font-bold text-white rounded-lg transition-colors outline-none ${
                  dialog.type === 'error' ? 'bg-red-500 hover:bg-red-600' :
                  dialog.type === 'success' ? 'bg-emerald-500 hover:bg-emerald-600' :
                  'bg-sky-500 hover:bg-sky-600'
                }`}
              >
                {dialog.type === 'confirm' ? 'Aceptar' : 'Entendido'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Instructivo de Uso y Lógica Matemática v3.0 */}
      {showGuide && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-[#0f172a] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black tracking-tight">Instructivo de Uso y Lógica Matemática — DealFlow v3.0</h3>
                <p className="text-xs text-slate-300">Guía rápida de las 6 entradas, Drag & Drop y las 5 Máscaras KPI</p>
              </div>
              <button onClick={() => setShowGuide(false)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-xs text-slate-700 leading-relaxed">
              <div>
                <h4 className="font-black text-slate-900 uppercase tracking-wider mb-2">1. Las 6 Modalidades de Registro</h4>
                <ul className="space-y-1.5 list-disc pl-5">
                  <li><strong>Rendición por Boleta:</strong> Gastos menores con boleta física/electrónica. Descuenta 100% de <em>Caja Principal</em>.</li>
                  <li><strong>Rendición por Factura:</strong> Facturas a E-Voltage SpA (RUT <code>77.170.063-2</code>). Exige <strong>RUT Proveedor obligatorio</strong>, calcula IVA 19% y permite elegir <em>Caja Principal</em>, <em>Casa Comercial</em> o <em>Fondos Mixtos</em>.</li>
                  <li><strong>Gasto Sin Respaldo:</strong> Solo casos excepcionales (<em>Viáticos</em>, <em>Bonos por Movilización</em> u <em>Otros</em> + justificación). Entra a <em>Bandeja Gerencia</em> sin duplicar descuento en Caja Principal.</li>
                  <li><strong>Ingreso de Dinero / Saldo Inicial:</strong> Inyecciones de fondos recibidos. Se registran aprobados para no inflar pendientes.</li>
                  <li><strong>Nota de Crédito:</strong> Saldo a favor en tienda/comercio. Exige <strong>N° Nota de Crédito</strong> y <strong>N° Factura Asociada</strong> obligatorios.</li>
                </ul>
              </div>
              <div>
                <h4 className="font-black text-slate-900 uppercase tracking-wider mb-2">2. Carga Rápida (Drag & Drop) y Anti-Duplicados</h4>
                <p>Puedes <strong>arrastrar y soltar</strong> imágenes o PDFs directamente en el recuadro de carga (o usar cámara/carpeta). El sistema bloquea automáticamente facturas o boletas duplicadas por <code>RUT Proveedor + N° Documento</code>.</p>
              </div>
              <div>
                <h4 className="font-black text-slate-900 uppercase tracking-wider mb-2">3. Lógica de las 5 Máscaras KPI Superiores</h4>
                <ol className="space-y-1.5 list-decimal pl-5">
                  <li><strong>Fondos por Rendir Global:</strong> <code>Ingresos Recibidos − Total Gastado Caja Principal</code> (muestra saldo neto real y barra % Aprobado/Pendiente).</li>
                  <li><strong>Fondo Caja Principal:</strong> Solo Boletas y Facturas imputadas a Caja Principal (conciliación directa con KAME ERP).</li>
                  <li><strong>Casa Comercial:</strong> <code>Notas de Crédito − Gastos Casa Comercial</code>, con desglose por RUT/proveedor. Nunca se descuenta del efectivo.</li>
                  <li><strong>A Liquidación de Sueldo:</strong> Gastos Sin Respaldo asignados por Gerencia a nómina con mes y estado <code>POR PAGAR</code> / <code>PAGADO</code>.</li>
                  <li><strong>Fondos Sin Respaldo (Gerencia):</strong> Bandeja ámbar pendiente de resolución (<em>+ Boleta Manual</em> o <em>A Liquidación</em>).</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Reconexión Segura de Google (si expira la sesión en segundo plano) */}
      {isAuthExpired && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 text-center shadow-xl border border-slate-200">
            <div className="h-14 w-14 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-200">
              <ShieldAlert className="h-8 w-8 text-amber-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Sesión de Google expirada</h3>
            <p className="text-xs text-slate-600 mb-6 leading-relaxed">
              Por seguridad, el token corporativo de Google caduca tras 1 hora de uso. 
              <strong> Tus datos en pantalla y archivos adjuntos están seguros y no se perderán</strong>. 
              Reconéctate en un clic para continuar guardando.
            </p>
            <div className="flex flex-col gap-2">
              <button 
                onClick={() => login()} 
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm transition-colors text-sm"
              >
                <RefreshCcw className="h-4 w-4" /> Reconectar con Google
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
  );
}

export default App;
