import WorkspaceLive from './WorkspaceLive'
import ManageFoldersStudio from './ManageFoldersStudio'
import JobsMonitor from './JobsMonitor'
import ApprovalsInbox from './ApprovalsInbox'
import ObservabilityConsole from './ObservabilityConsole'
import GovernanceConsole from './GovernanceConsole'
import ActivityAuditViewer from './ActivityAuditViewer'
import LoginScreen from './LoginScreen'
import ThemeAppearanceStudio from './ThemeAppearanceStudio'
import type { ThemeConfig } from './ThemeAppearanceStudio'
import { resolveUnifiedTheme, applyResolvedThemeToDocument } from './theme/themeRuntime'
import IamRolesStudio from './IamRolesStudio'
import AccessDirectoryStudio from './AccessDirectoryStudio'
import TenantApplicationsStudio from './TenantApplicationsStudio'
import TenantIntegrationsStudio from './TenantIntegrationsStudio'
import AssetManagementStudio from './AssetManagementStudio'
import EnvironmentTenantModal from './EnvironmentTenantModal'
import ArtifactsRegistryStudio from './ArtifactsRegistryStudio'
import KnowledgeStudio from './KnowledgeStudio'
import TestStudio from './TestStudio'
import DeploymentReleasesStudio from './DeploymentReleasesStudio'
import PlatformControlCenterStudio from './PlatformControlCenterStudio'
import OrganizationTenantStudio from './OrganizationTenantStudio'
import ProcessCaptureAdmin from './ProcessCaptureAdmin'
import UniversalDesignerShell from './components/designer-framework/UniversalDesignerShell'
import {
  readStudioFromUrl,
  syncStudioUrl,
  studioIdToSidebarName,
  sidebarNameToStudioId,
} from './components/designer-framework/StudioRouter'
import GuideModal from './GuideModal'
import FooterInfoModal, { type FooterModalTab } from './FooterInfoModal'
import ApplicationRegistry from './components/application-registry/ApplicationRegistry'
import DataServiceStudio from './components/DataServiceStudio'
import MailManagementStudio from './components/MailManagementStudio'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AppWindow,
  ArrowRight,
  Bell,
  BookOpen,
  Bot,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Command,
  Database,
  FileText,
  Folder,
  FolderClosed,
  FolderKanban,
  Globe,
  KeyRound,
  Layers3,
  ListTodo,
  LogOut,
  MoreHorizontal,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
  Zap
} from 'lucide-react'
import {
  CANONICAL_NAVIGATION_GROUPS,
  ALL_CANONICAL_DESTINATIONS,
  resolveCanonicalDestination,
  searchCanonicalDestinations,
} from './navigation/navigationRegistry'
import './App.css'


const themeStorageKey = 'nextgen.theme.config.v2'
const DARK_THEMES = ['Woodland', 'Midnight Aurora', 'Wraith', 'Next Gen Ultra', 'Deep Space', 'Cyberpunk Neon', 'Emerald Empire', 'Crimson Velvet', 'Oceanic Depth', 'Jet Black', 'Obsidian Glass', 'Aurora Glass']

export function isLuminanceDark(hexColor?: string): boolean {
  if (!hexColor) return false
  const hex = hexColor.trim().replace('#', '')
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16)
    const g = parseInt(hex[1] + hex[1], 16)
    const b = parseInt(hex[2] + hex[2], 16)
    return (0.299 * r + 0.587 * g + 0.114 * b) < 140
  }
  if (hex.length === 6) {
    const r = parseInt(hex.substring(0, 2), 16)
    const g = parseInt(hex.substring(2, 4), 16)
    const b = parseInt(hex.substring(4, 6), 16)
    return (0.299 * r + 0.587 * g + 0.114 * b) < 140
  }
  return false
}

export function computeIsDarkBackdrop(config: ThemeConfig): boolean {
  if (Boolean(config.activeBackground)) return true
  if (config.backgroundColor && isLuminanceDark(config.backgroundColor)) return true
  if (config.cardColor && isLuminanceDark(config.cardColor)) return true
  return DARK_THEMES.includes(config.activeTheme)
}

function loadThemeConfig(): ThemeConfig {
  try {
    const raw = JSON.parse(localStorage.getItem(themeStorageKey) || 'null')
    if (raw && typeof raw === 'object' && raw.activeTheme) return raw
  } catch {}
  return {
    activeTheme: 'Champagne Glass',
    activeFont: 'Plus Jakarta Sans',
    activeIconSet: 'Glassmorphic Hologram',
    activeTextSize: 'Small',
    panelOpacity: 0.85,
    activeBackground: null,
  }
}

type TenantOption = {id:string;name:string;slug:string;organization_id?:string|null}
type TreeNode = { id: string; name: string; kind: 'org'|'folder'|'project'|'environment'; children?: TreeNode[] }

export const groups = CANONICAL_NAVIGATION_GROUPS
export const flatLinks = ALL_CANONICAL_DESTINATIONS
const authStorage='architectiq.native.session.v1'
type SavedSession={token:string;tenant:string}
function readSession():SavedSession|null {
 try {const v=JSON.parse(sessionStorage.getItem(authStorage)||'null');return typeof v?.token==='string'&&typeof v?.tenant==='string'?v:null}catch{return null}
}
function clearSession(){sessionStorage.removeItem(authStorage)}

function TreeItem({node,depth,expanded,toggle,selected,select}:{node:TreeNode;depth:number;expanded:Set<string>;toggle:(id:string)=>void;selected:string;select:(node:TreeNode)=>void}) {
 const has=!!node.children?.length;const open=expanded.has(node.id);const Icon=node.kind==='org'?Database:node.kind==='folder'?(open?Folder:FolderClosed):node.kind==='project'?Layers3:Zap;
 return <div><button className={`tree-row ${selected===node.id?'tree-selected':''}`} style={{paddingLeft:10+depth*16}} onClick={()=>{select(node);if(has)toggle(node.id)}} aria-expanded={has?open:undefined}><span className="tree-chevron">{has?(open?<ChevronDown size={13}/>:<ChevronRight size={13}/>):null}</span><Icon size={15}/><span>{node.name}</span></button>{has&&open&&node.children?.map(child=><TreeItem key={child.id} node={child} depth={depth+1} expanded={expanded} toggle={toggle} selected={selected} select={select}/>)}</div>
}

function TrendChart(){
 return (
  <div className="trend-visual">
   <div className="chart-legend"><span><i className="legend-purple"/> Execution throughput</span><span><i className="legend-cyan"/> Queue arrivals</span></div>
   <svg viewBox="0 0 720 225" preserveAspectRatio="none" role="img" aria-label="Illustrative execution throughput and queue arrivals trends">
    <defs>
     <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#aa82ff" stopOpacity=".38"/><stop offset="1" stopColor="#aa82ff" stopOpacity="0"/></linearGradient>
     <linearGradient id="trendStroke"><stop stopColor="#8b7aff"/><stop offset="1" stopColor="#65d5f7"/></linearGradient>
    </defs>
    {[45,90,135,180].map(y=><line key={y} x1="0" x2="720" y1={y} y2={y} stroke="currentColor" strokeOpacity=".10" strokeDasharray="4 8"/>)}
    <path d="M0 174 C50 165 72 183 120 160 S193 180 235 145 S295 80 345 100 S405 30 455 74 S520 175 565 126 S635 40 720 35 L720 225 L0 225 Z" fill="url(#trendFill)"/>
    <path d="M0 174 C50 165 72 183 120 160 S193 180 235 145 S295 80 345 100 S405 30 455 74 S520 175 565 126 S635 40 720 35" fill="none" stroke="url(#trendStroke)" strokeWidth="4" strokeLinecap="round"/>
    <path d="M0 195 C80 205 120 178 170 188 S260 165 320 182 S430 128 500 142 S610 95 720 115" fill="none" stroke="#43d6c6" strokeWidth="2.5" strokeDasharray="8 7" strokeLinecap="round"/>
    <circle cx="455" cy="74" r="7" fill="#c3a5ff" stroke="#241d48" strokeWidth="4"/>
   </svg>
   <div className="chart-times"><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>23:59</span></div>
  </div>
 )
}

function App(){
 const [savedSession]=useState(readSession);const [token,setToken]=useState(savedSession?.token||'');const [tenant,setTenant]=useState(savedSession?.tenant||'');const [tenants,setTenants]=useState<TenantOption[]>([]);const [restoring,setRestoring]=useState(!!savedSession);const [liveNodes,setLiveNodes]=useState<TreeNode[]>([]);const [workspaceError,setWorkspaceError]=useState('');const nodes=liveNodes;
 const [summaryData,setSummaryData]=useState<{organizations:number;folders:number;projects:number;active_projects:number;archived_projects:number}|null>(null);
 const [overviewData,setOverviewData]=useState<{throughput_24h?:number;open_incidents?:Record<string,number>;sla_health_pct?:number;service_health?:string}|null>(null);
 const [active,setActive]=useState(() => {
   const routeInfo = readStudioFromUrl()
   if (routeInfo.studioId) {
     const sidebar = studioIdToSidebarName(routeInfo.studioId)
     if (sidebar) return sidebar
   }
   try {
     const saved = sessionStorage.getItem('architectiq.active_view')
     if (saved) return saved
   } catch {}
   return 'Folders & Hierarchy'
 });

 useEffect(() => {
   const handlePopState = () => {
     const routeInfo = readStudioFromUrl()
     if (routeInfo.studioId) {
       const sidebarName = studioIdToSidebarName(routeInfo.studioId)
       if (sidebarName) {
         setActive(sidebarName)
       }
     }
   }
   window.addEventListener('popstate', handlePopState)
   return () => window.removeEventListener('popstate', handlePopState)
 }, []);
 const [currentEnv,setCurrentEnv]=useState<'DEV'|'TEST'|'UAT'|'CANARY'|'PROD'>('DEV');
 const [search,setSearch]=useState(false);
 const [query,setQuery]=useState('');
 const [collapsed,setCollapsed]=useState<boolean>(() => {
   try {
     const raw = localStorage.getItem('architectiq:nav_preferences')
     if (raw) {
       const parsed = JSON.parse(raw)
       if (typeof parsed.collapsed === 'boolean') return parsed.collapsed
     }
   } catch {}
   return false
 });
 const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => {
   try {
     const raw = localStorage.getItem('architectiq:nav_preferences')
     if (raw) {
       const parsed = JSON.parse(raw)
       if (Array.isArray(parsed.expandedGroups)) return new Set(parsed.expandedGroups)
     }
   } catch {}
   return new Set(CANONICAL_NAVIGATION_GROUPS.map(g => g.title))
 });
 const [navSearchQuery, setNavSearchQuery] = useState('');
 const [collapsedFlyoutGroup, setCollapsedFlyoutGroup] = useState<string | null>(null);
 const [pinnedFlyoutGroup, setPinnedFlyoutGroup] = useState<string | null>(null);
 const flyoutTimerRef = useRef<any>(null);

 const clearFlyoutTimer = useCallback(() => {
  if (flyoutTimerRef.current) {
   clearTimeout(flyoutTimerRef.current);
   flyoutTimerRef.current = null;
  }
 }, []);

 const openFlyoutGroup = useCallback((groupId: string) => {
  clearFlyoutTimer();
  setCollapsedFlyoutGroup(groupId);
 }, [clearFlyoutTimer]);

 const scheduleCloseFlyoutGroup = useCallback((_groupId?: string) => {
  clearFlyoutTimer();
  flyoutTimerRef.current = setTimeout(() => {
   setPinnedFlyoutGroup(currentPinned => {
    if (!currentPinned) {
     setCollapsedFlyoutGroup(null);
    }
    return currentPinned;
   });
  }, 450);
 }, [clearFlyoutTimer]);

 useEffect(() => {
    return () => {
      if (flyoutTimerRef.current) {
        clearTimeout(flyoutTimerRef.current);
        flyoutTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
   if (!collapsedFlyoutGroup && !pinnedFlyoutGroup) return;
   const handleClickOutside = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && !target.closest('.collapsed-nav-group-wrapper') && !target.closest('.sidebar-collapsed-flyout-popover')) {
     setPinnedFlyoutGroup(null);
     setCollapsedFlyoutGroup(null);
    }
   };
   const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
     setPinnedFlyoutGroup(null);
     setCollapsedFlyoutGroup(null);
    }
   };
   document.addEventListener('pointerdown', handleClickOutside);
   document.addEventListener('keydown', handleKeyDown);
   return () => {
    document.removeEventListener('pointerdown', handleClickOutside);
    document.removeEventListener('keydown', handleKeyDown);
   };
  }, [collapsedFlyoutGroup, pinnedFlyoutGroup]);

 useEffect(() => {
   try {
     localStorage.setItem('architectiq:nav_preferences', JSON.stringify({
       collapsed,
       expandedGroups: Array.from(expandedGroups)
     }))
   } catch {}
 }, [collapsed, expandedGroups]);

 const [mobile,setMobile]=useState(false);
 const [treeOpen,setTreeOpen]=useState<Set<string>>(new Set());
 const [selected,setSelected]=useState<TreeNode|null>(null);
 const [notification,setNotification]=useState(false);
 const [newTenantModal,setNewTenantModal]=useState(false);const [newTenantName,setNewTenantName]=useState('');const [tenantCreating,setTenantCreating]=useState(false);const [tenantCreateError,setTenantCreateError]=useState('');
 const [currentUserRole, setCurrentUserRole] = useState('Tenant Admin');
 const [deviceActivationCode, setDeviceActivationCode] = useState<string>(() => {
   try {
     const p = new URLSearchParams(window.location.search)
     return p.get('code') || p.get('activate_code') || ''
   } catch {
     return ''
   }
 });
 const [showDeviceActivateModal, setShowDeviceActivateModal] = useState<boolean>(() => {
   try {
     const p = new URLSearchParams(window.location.search)
     return !!(p.get('code') || p.get('activate_code'))
   } catch {
     return false
   }
 });
 const [activatingDevice, setActivatingDevice] = useState<boolean>(false);
 const [activateSuccessMsg, setActivateSuccessMsg] = useState<string>('');
 const [activateErrorMsg, setActivateErrorMsg] = useState<string>('');
 const [envModalOpen, setEnvModalOpen] = useState(false);
 const [envDropdownOpen, setEnvDropdownOpen] = useState(false);
 const envDropdownRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
   const handleClickOutside = (e: MouseEvent) => {
     if (envDropdownRef.current && !envDropdownRef.current.contains(e.target as Node)) {
       setEnvDropdownOpen(false);
     }
   };
   const handleKeyDown = (e: KeyboardEvent) => {
     if (e.key === 'Escape') {
       setEnvDropdownOpen(false);
     }
   };
   if (envDropdownOpen) {
     document.addEventListener('mousedown', handleClickOutside);
     document.addEventListener('keydown', handleKeyDown);
   }
   return () => {
     document.removeEventListener('mousedown', handleClickOutside);
     document.removeEventListener('keydown', handleKeyDown);
   };
 }, [envDropdownOpen]);
 const [guideModalOpen, setGuideModalOpen] = useState(false);
 const [footerModalTab, setFooterModalTab] = useState<FooterModalTab | null>(null);
 const toggleGroup = (title: string) => {
   setExpandedGroups(prev => {
     const next = new Set(prev)
     if (next.has(title)) next.delete(title)
     else next.add(title)
     return next
   })
 };
 useEffect(()=>{if(!token)return;let cancelled=false;fetch(`/api/v1/tenants/${tenant}/workspace/tree`,{headers:{Authorization:`Bearer ${token}`}}).then(async r=>{if(r.status===401){clearSession();setToken('');throw new Error('Session expired')}if(!r.ok)throw new Error(`Workspace HTTP ${r.status}`);return r.json()}).then(data=>{if(!cancelled){setLiveNodes(data);setWorkspaceError('');if(data.length>0){setSelected(prev=>prev||data[0])}}}).catch(e=>{if(!cancelled)setWorkspaceError(String(e))});return()=>{cancelled=true}},[token,tenant]);
 useEffect(()=>{
  if(!token||!tenant)return;let cancelled=false;
  fetch(`/api/v1/tenants/${tenant}/workspace/summary`,{headers:{Authorization:`Bearer ${token}`}}).then(r=>r.ok?r.json():null).then(d=>{if(!cancelled&&d)setSummaryData(d)}).catch(()=>{});
  fetch(`/api/v1/tenants/${tenant}/workspace/observability/overview`,{headers:{Authorization:`Bearer ${token}`}}).then(r=>r.ok?r.json():null).then(d=>{if(!cancelled&&d)setOverviewData(d)}).catch(()=>{});
  return()=>{cancelled=true};
 },[token,tenant]);
 useEffect(()=>{
  if(!savedSession)return;
  const controller=new AbortController();
  fetch('/api/v1/me/tenants',{headers:{Authorization:`Bearer ${savedSession.token}`},signal:controller.signal})
   .then(async r=>{if(!r.ok)throw new Error(`Session verification failed (${r.status})`);return r.json()})
   .then((available:TenantOption[])=>{
     if(controller.signal.aborted)return;
     if(!Array.isArray(available)||!available.length)throw new Error('No authorized tenants');
     setTenants(available);
     if(!available.some(t=>t.id===savedSession.tenant)){
       setTenant(available[0].id);
       sessionStorage.setItem(authStorage,JSON.stringify({token:savedSession.token,tenant:available[0].id}));
     }
   })
   .catch(()=>{if(!controller.signal.aborted){clearSession();setToken('');setTenant('');setTenants([]);setLiveNodes([])}})
   .finally(()=>{if(!controller.signal.aborted)setRestoring(false)});
  return()=>controller.abort();
 },[savedSession]);
 const unauthorized=useCallback(()=>{clearSession();setToken('');setTenant('');setLiveNodes([]);setTenants([])},[]);
 const changed=useCallback(()=>{fetch(`/api/v1/tenants/${tenant}/workspace/tree`,{headers:{Authorization:`Bearer ${token}`}}).then(r=>r.ok?r.json():Promise.reject(new Error(`HTTP ${r.status}`))).then(setLiveNodes).catch(e=>setWorkspaceError(String(e)))},[tenant,token]);

  const [platformOrganizations, setPlatformOrganizations] = useState<Array<{ id: string; name: string; slug: string; logo_url?: string }>>([])
  const [activeOrg, setActiveOrg] = useState<{ id?: string; name: string; logo_url?: string }>(() => {
    try {
      const saved = localStorage.getItem('architectiq.active_org')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed?.name && !parsed.name.includes('Break Glass') && !parsed.name.includes('Test Org')) {
          return parsed
        }
      }
    } catch {}
    return { name: 'Citibank Global', logo_url: 'https://upload.wikimedia.org/wikipedia/commons/1/1b/Citi.svg' }
  })
  const visibleTenants = useMemo(
    () => activeOrg.id ? tenants.filter(t => t.organization_id === activeOrg.id) : tenants,
    [activeOrg.id, tenants]
  )
  useEffect(() => {
    if (!activeOrg.id || visibleTenants.length === 0) return
    if (visibleTenants.some(t => t.id === tenant)) return
    const nextTenant = visibleTenants[0].id
    setTenant(nextTenant)
    setLiveNodes([])
    setSelected(null)
    sessionStorage.setItem(authStorage, JSON.stringify({ token, tenant: nextTenant }))
  }, [activeOrg.id, tenant, token, visibleTenants])
  useEffect(() => {
    const handleOrgUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail && detail.name) {
        setActiveOrg(prev => ({ ...prev, ...detail }))
        try {
          localStorage.setItem('architectiq.active_org', JSON.stringify({ id: detail.id, name: detail.name, logo_url: detail.logo_url }))
        } catch {}
      }
    }
    window.addEventListener('architectiq:org_updated', handleOrgUpdate)
    return () => window.removeEventListener('architectiq:org_updated', handleOrgUpdate)
  }, [])
  useEffect(() => {
    if (!token) return
    fetch('/api/v1/control-plane/organizations', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.ok ? r.json() : fetch('/api/v1/platform/organizations', { headers: { Authorization: `Bearer ${token}` } }).then(x => x.json()))
      .then((list: Array<{ id: string; name: string; slug: string; logo_url?: string }>) => {
        if (Array.isArray(list) && list.length > 0) {
          setPlatformOrganizations(list)
          const current = list.find(o => o.id === activeOrg.id || o.slug === 'citibank-global' || o.name.toLowerCase().includes('citibank')) || list[0]
          setActiveOrg({ id: current.id, name: current.name, logo_url: current.logo_url || undefined })
          try {
            localStorage.setItem('architectiq.active_org', JSON.stringify({ id: current.id, name: current.name, logo_url: current.logo_url }))
          } catch {}
        }
      })
      .catch(() => {})
  }, [token])
 async function logout(){try{await fetch('/api/v1/auth/native/logout',{method:'POST',headers:{Authorization:`Bearer ${token}`}})}finally{clearSession();setToken('');setTenant('');setLiveNodes([]);setTenants([])}}
 async function handleCreateTenant(e: React.FormEvent){
  e.preventDefault();
  if(!newTenantName.trim())return;
  setTenantCreating(true);
  setTenantCreateError('');
  try {
   const res = await fetch('/api/v1/tenants',{
    method: 'POST',
    headers: {'Content-Type':'application/json', Authorization: `Bearer ${token}`},
    body: JSON.stringify({name: newTenantName.trim()})
   });
   if(!res.ok) throw new Error(`Create failed (${res.status})`);
   const created: TenantOption = await res.json();
   setTenants(prev => [...prev, created]);
   setTenant(created.id);
   sessionStorage.setItem(authStorage, JSON.stringify({token, tenant: created.id}));
   setNewTenantName('');
   setNewTenantModal(false);
   setLiveNodes([]);
  } catch(err) {
   setTenantCreateError(err instanceof Error ? err.message : 'Failed to create tenant');
  } finally {
   setTenantCreating(false);
  }
 }

 async function handleAuthorizeEndpoint(e: React.FormEvent) {
  e.preventDefault();
  if (!deviceActivationCode || !token) return;
  setActivatingDevice(true);
  setActivateErrorMsg('');
  setActivateSuccessMsg('');
  try {
   const res = await fetch('/api/v1/capture/agents/enroll/authorize', {
    method: 'POST',
    headers: {
     'Content-Type': 'application/json',
     Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
     user_code: deviceActivationCode.trim().toUpperCase(),
     tenant_id: tenant || '242c817b-d701-4583-8e29-c22c99b381e6'
    })
   });
   if (res.ok) {
    const data = await res.json();
    setActivateSuccessMsg(`Workstation '${data.agent_hostname}' authorized successfully!`);
    setTimeout(() => {
     setShowDeviceActivateModal(false);
     setActivateSuccessMsg('');
     setActive('Process Capture Studio');
     try {
      window.history.replaceState({}, document.title, window.location.pathname.replace(/\/activate\/?/, '') || '/');
     } catch {}
    }, 1200);
   } else {
    const err = await res.json();
    setActivateErrorMsg(err.detail || 'Failed to authorize workstation code.');
   }
  } catch (err: any) {
   setActivateErrorMsg(err.message || 'Network error authorizing workstation.');
  } finally {
   setActivatingDevice(false);
  }
 }
 const [themeConfig, setThemeConfig] = useState<ThemeConfig>(loadThemeConfig)
 const updateTheme = (updated: Partial<ThemeConfig>) => {
  setThemeConfig(prev => {
   const next = { ...prev, ...updated }
   localStorage.setItem(themeStorageKey, JSON.stringify(next))
   return next
  })
 }
 const resolvedTheme = useMemo(() => resolveUnifiedTheme(themeConfig), [themeConfig])
 const themeClass = resolvedTheme.themeClass
 const isGlass = resolvedTheme.isGlass
 const dark = resolvedTheme.isDark

 useEffect(() => {
  applyResolvedThemeToDocument(resolvedTheme)
 }, [resolvedTheme])

 const matches = useMemo(() => flatLinks.filter(x => x.name.toLowerCase().includes(query.toLowerCase())), [query])

 useEffect(() => {
  const f = (e: KeyboardEvent) => {
   if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    setSearch(true)
   }
   if (e.key === 'Escape') {
    setSearch(false)
    setMobile(false)
    setNotification(false)
   }
  }
  window.addEventListener('keydown', f)
  return () => window.removeEventListener('keydown', f)
 }, [])

 const hasWallpaper = Boolean(themeConfig.activeBackground)
 const rootStyle = {
  ...resolvedTheme.cssVariables,
  '--card-custom': resolvedTheme.cssVariables['--card'],
  fontFamily: resolvedTheme.fontFamily,
  fontSize: resolvedTheme.textScaleRem,
 } as React.CSSProperties

 const isDark = dark || (themeConfig.cardColor ? isLuminanceDark(themeConfig.cardColor) : false)
 const brandLogo = isDark ? '/brand/logo-dark.png' : '/brand/logo-light.png'
 const brandShield = isDark ? '/brand/shield-hd.png' : '/brand/shield-light.png'
 const ambientOverlay = isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.25)'

 if (restoring) return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--background)', color: 'var(--foreground)' }}>Restoring secure session…</main>
 if (!token) {
  return (
   <div className={`app-root ${themeClass} ${isGlass ? 'glass-mode' : ''} ${dark ? 'dark' : ''} ${hasWallpaper ? 'has-wallpaper' : ''} icon-set-${themeConfig.activeIconSet.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} style={rootStyle}>
    {themeConfig.activeBackground && (
     <div style={{ position: 'fixed', inset: 0, background: ambientOverlay, backdropFilter: 'blur(2px)', pointerEvents: 'none', zIndex: 1 }} />
    )}
    {isGlass && !themeConfig.activeBackground && (
     <div className="blob-container">
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />
     </div>
    )}
    <LoginScreen
     brandLogo={brandLogo}
     activeTheme={themeConfig.activeTheme}
     onLogin={(value, t, available) => {
      sessionStorage.setItem(authStorage, JSON.stringify({ token: value, tenant: t }))
      setTenants(available)
      setTenant(t)
      setToken(value)
     }}
    />
   </div>
  )
 }

 const navigate = (name: string) => {
   const canonical = resolveCanonicalDestination(name)
   const targetName = canonical ? canonical.name : name
   setActive(targetName)
   setSearch(false)
   setMobile(false)
   setQuery('')
   setNavSearchQuery('')
   setCollapsedFlyoutGroup(null)
   setPinnedFlyoutGroup(null)
   const studioId = sidebarNameToStudioId(targetName) || (canonical ? sidebarNameToStudioId(canonical.route) : null)
   if (studioId) {
     syncStudioUrl(studioId)
   }
   try {
     sessionStorage.setItem('architectiq.active_view', targetName)
   } catch {}
 }
 const toggle = (id: string) => setTreeOpen(old => { const n = new Set(old); if (n.has(id)) n.delete(id); else n.add(id); return n })
 const select = (n: TreeNode) => { setSelected(n); setActive('Explorer') }

 const isDashboard = active === 'Dashboard'
 const isFoldersStudio = (active === 'Folders & Hierarchy' || active === 'Explorer' || active === 'Workspaces & Folders' || active === 'Workspace Management') && !isDashboard
 const isArtifactsStudio = active === 'Artifacts Registry'
 const isKnowledgeStudio = false
 const isTestStudio = false
 const isDataService = active === 'Data Service' || active === 'Data Manager'
 const isMailManagement = active === 'Mail Management' || active === 'Mail Manager'
 const isDesignStudio =
   active === 'Universal Designer' ||
   active === 'Flow Studio' ||
   active === 'Agent Studio' ||
   active === 'Agent Builder' ||
   active === 'Document Studio' ||
   active === 'Knowledge Studio' ||
   active === 'App Studio' ||
   active === 'Process Capture Studio' ||
   active === 'Skills Studio' ||
   active === 'Test Studio'
 const isDeploymentReleasesStudio = active === 'Release Manager' || active === 'Deployment Pipelines' || active === 'Packages & Versions'
 const isAdministration =
   active === 'Organization & Tenants' ||
   active === 'Manage Organizations & Tenants' ||
   active === 'Manage Organization and Tenant' ||
   active === 'Manage Organization & Tenant' ||
   active === 'Manage Organizations' ||
   active === 'Tenants' ||
   active === 'Manage Tenants' ||
   active === 'Environments' ||
   active === 'Users, Groups & Teams' ||
   active === 'Roles & Permissions' ||
   active === 'Identity & SSO' ||
   active === 'Integrations & MCP' ||
   active === 'Repositories & Artifacts' ||
   active === 'Repositories & APIs' ||
   active === 'Compute & Capacity' ||
   active === 'Licensing & Usage' ||
    active === 'Audit & Logs' ||
    active === 'Audit & Log'
 const isTenantEnvs = !isAdministration && (active === 'Environment Settings' || active === 'Tenant Environments')
 const isExplorer = active === 'Projects'
 const isTenantAppsStudio = active === 'Applications' || active === 'General Settings'
 const isIamStudio = !isAdministration && (active === 'Role Catalog' || active === 'Build Custom Role' || active === 'Permission Matrix' || active === 'Segregation of Duties')
 const isAccessDirectoryStudio = !isAdministration && (active === 'Access Groups' || active === 'Identity Providers' || active === 'Map IdP Groups' || active === 'User Directory' || active === 'Pending Approvals' || active === 'Groups & Teams' || active === 'SSO & Mapping' || active === 'Users & Access' || active === 'Users & Approvals')
 const isTenantIntegrationsStudio = !isAdministration && (active === 'Bot Agents' || active === 'Connected Systems & MCP' || active === 'Connected Systems' || active === 'Code Repositories' || active === 'API & Webhooks' || active === '6. Integrations')
 const isAssetManagement = !isAdministration && (active === 'Asset Management' || active === 'Assets & Credentials' || active === 'Assets')
 const isJobsOperations = active === 'Execution Center' || active === 'Queues & Transactions' || active === 'Schedules & Triggers' || active === 'Runners & Workers' || active === 'Jobs & Executions' || active === 'Run & Operate' || active === 'Schedules' || active === 'Queues & Approvals'
 const isApprovalsInbox = active === 'My Tasks' || active === 'Human Tasks & Approvals' || active === 'Approvals'
 const isObservability = active === 'Observability Dashboard' || active === 'SLA & Performance' || active === 'Incidents & Alerts' || active === 'Support & Runbooks' || active === 'Analytics & Reports' || active === 'Monitoring' || active === 'Monitor & Analyse' || active === 'Observability Console'
 const isGovernance = active === 'Governance Console' || active === 'Security Policies & MFA' || active === 'Data Protection & PII' || active === 'AI Model Governance' || active === 'Compliance & Attestation' || active === 'Governance'
 const isAuditViewer = active === 'Activity Audit Logs' || active === 'Audit Logs'
 const isPlatformControlCenter = !isAdministration && (
   active === 'Platform Control Center' ||
   active === 'Platform Overview & Health' ||
   active === 'Infrastructure Inventory' ||
   active === 'Background Jobs & Maintenance' ||
   active === 'Platform Configuration & Flags' ||
   active === 'Platform Administration' ||
   active === 'Tenant Fleet'
 )
 const isPlatformMgmt = false
 const isTenantMgmt = false
 const studio = flatLinks.some(l => l.name === active)
 const liveThroughput = overviewData?.throughput_24h ?? 0
 const hasRuns = liveThroughput > 0

 return (
  <div className={`app-root ${themeClass} ${isGlass ? 'glass-mode' : ''} ${dark ? 'dark' : ''} ${hasWallpaper ? 'has-wallpaper' : ''} icon-set-${themeConfig.activeIconSet.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} style={rootStyle}>
   {themeConfig.activeBackground && (
    <div style={{ position: 'fixed', inset: 0, background: ambientOverlay, backdropFilter: 'blur(2px)', pointerEvents: 'none', zIndex: 1 }} />
   )}
   {isGlass && !themeConfig.activeBackground && (
    <div className="blob-container">
     <div className="blob blob-1" />
     <div className="blob blob-2" />
     <div className="blob blob-3" />
    </div>
   )}

   <div className="shell-container">
    {mobile && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobile(false)} />}
    <aside className={`nextgen-sidebar ${collapsed ? 'collapsed' : ''} ${mobile ? 'mobile-open' : ''}`}>
     <div className="sidebar-top-header">
      <button className="sidebar-brand-btn" onClick={() => navigate('Workspaces & Folders')} title="ArchitectIQ Home">
       {collapsed ? (
        <img key={brandShield} src={brandShield} alt="ArchitectIQ" style={{ width: 28, height: 30, objectFit: 'contain' }} />
       ) : (
        <img key={brandLogo} src={brandLogo} alt="ArchitectIQ" style={{ height: 32, maxWidth: 175, objectFit: 'contain', display: 'block' }} />
       )}
      </button>
      <button
       type="button"
       className="sidebar-collapse-toggle-btn"
       onClick={() => setCollapsed(v => !v)}
       title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
       aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
       {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
      </button>
     </div>

     {!collapsed && (
      <div className="sidebar-search-box">
       <Search size={13} className="sidebar-search-icon" />
       <input
        type="text"
        className="sidebar-search-input"
        placeholder="Search 51 destinations..."
        value={navSearchQuery}
        onChange={e => setNavSearchQuery(e.target.value)}
        aria-label="Search navigation destinations"
       />
       {navSearchQuery && (
        <button
         type="button"
         className="sidebar-search-clear-btn"
         onClick={() => setNavSearchQuery('')}
         title="Clear search"
         aria-label="Clear search"
        >
         <X size={12} />
        </button>
       )}
      </div>
     )}

     <nav aria-label="Main navigation" className="sidebar-nav-scroll">
      {!collapsed && navSearchQuery.trim() ? (
       <div className="sidebar-search-results">
        <div className="sidebar-search-results-header">
         <span>RESULTS ({searchCanonicalDestinations(navSearchQuery).length})</span>
        </div>
        {searchCanonicalDestinations(navSearchQuery).length === 0 ? (
         <div className="sidebar-search-empty">
          No destinations match "{navSearchQuery}"
         </div>
        ) : (
         searchCanonicalDestinations(navSearchQuery).map(dest => {
          const DestIcon = dest.icon
          const isActive = active === dest.name || dest.aliases?.includes(active)
          return (
           <button
            key={dest.id}
            type="button"
            className={`nextgen-nav-item search-result-item ${isActive ? 'active' : ''}`}
            onClick={() => {
             navigate(dest.name)
             setNavSearchQuery('')
            }}
            title={`${dest.name} (${dest.group})`}
           >
            <DestIcon size={14} />
            <div className="nav-item-text-wrap">
             <span className="nav-item-title">{dest.name}</span>
             <span className="nav-item-group-tag">{dest.group}</span>
            </div>
            {isActive && <span className="nav-active-dot" />}
           </button>
          )
         })
        )}
       </div>
      ) : (
       CANONICAL_NAVIGATION_GROUPS.map(group => {
        const isGroupExpanded = expandedGroups.has(group.title)
        const isAnyActiveInGroup = group.items.some(
         item => active === item.name || item.aliases?.includes(active)
        )
        const GroupIcon = group.items[0]?.icon || Workflow

        if (collapsed) {
         const isFlyoutOpen = collapsedFlyoutGroup === group.id || pinnedFlyoutGroup === group.id
         return (
          <div
           key={group.id}
           className="collapsed-nav-group-wrapper"
           onMouseEnter={() => openFlyoutGroup(group.id)}
           onMouseLeave={() => scheduleCloseFlyoutGroup(group.id)}
          >
           <button
            type="button"
            className={`collapsed-nav-group-btn ${isAnyActiveInGroup ? 'active' : ''} ${isFlyoutOpen ? 'flyout-active' : ''}`}
            onClick={(e) => {
             e.stopPropagation()
             if (pinnedFlyoutGroup === group.id) {
              setPinnedFlyoutGroup(null)
              setCollapsedFlyoutGroup(null)
             } else {
              setPinnedFlyoutGroup(group.id)
              setCollapsedFlyoutGroup(group.id)
             }
            }}
            onKeyDown={(e) => {
             if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              e.stopPropagation()
              if (pinnedFlyoutGroup === group.id) {
               setPinnedFlyoutGroup(null)
               setCollapsedFlyoutGroup(null)
              } else {
               setPinnedFlyoutGroup(group.id)
               setCollapsedFlyoutGroup(group.id)
              }
             } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault()
              setCollapsedFlyoutGroup(group.id)
              setTimeout(() => {
               const firstItem = document.querySelector('.sidebar-collapsed-flyout-popover .flyout-popover-item') as HTMLButtonElement | null
               firstItem?.focus()
              }, 50)
             } else if (e.key === 'Escape') {
              e.preventDefault()
              setPinnedFlyoutGroup(null)
              setCollapsedFlyoutGroup(null)
             }
            }}
            aria-label={group.title}
            aria-expanded={isFlyoutOpen}
           >
            <GroupIcon size={16} />
            {isAnyActiveInGroup && <span className="collapsed-active-indicator" />}
           </button>

           {isFlyoutOpen && (
            <div
             className="sidebar-collapsed-flyout-popover"
             role="menu"
             onMouseEnter={clearFlyoutTimer}
             onMouseLeave={() => scheduleCloseFlyoutGroup(group.id)}
            >
             <div className="flyout-popover-header">
              <span className="flyout-popover-title">{group.title}</span>
              <span className="flyout-popover-count">{group.items.length}</span>
             </div>
             <div className="flyout-popover-items">
              {group.items.map(item => {
               const ItemIcon = item.icon
               const isActive = active === item.name || item.aliases?.includes(active)
               return (
                <button
                 key={item.id}
                 type="button"
                 className={`flyout-popover-item ${isActive ? 'active' : ''}`}
                 onClick={() => {
                  navigate(item.name)
                  setPinnedFlyoutGroup(null)
                  setCollapsedFlyoutGroup(null)
                 }}
                 title={item.description || item.name}
                >
                 <ItemIcon size={14} />
                 <span>{item.name}</span>
                 {isActive && <span className="nav-active-dot" />}
                </button>
               )
              })}
             </div>
            </div>
           )}
          </div>
         )
        }

        return (
         <div
          key={group.id}
          className={`nav-group-section ${!isGroupExpanded ? 'is-collapsed' : ''} ${isAnyActiveInGroup ? 'has-active-child' : ''}`}
         >
          <button
           type="button"
           className="nav-group-header-btn"
           onClick={() => toggleGroup(group.title)}
           title={isGroupExpanded ? `Collapse ${group.title}` : `Expand ${group.title}`}
           aria-expanded={isGroupExpanded}
          >
           <span className="nav-group-chevron">
            {isGroupExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
           </span>
           <span className="nav-group-title-text">{group.title}</span>
           <span className="nav-group-count">{group.items.length}</span>
          </button>

          {isGroupExpanded && (
           <div className="nav-links-list">
            {group.items.map(item => {
             const ItemIcon = item.icon
             const isActive = active === item.name || item.aliases?.includes(active)
             return (
              <button
               key={item.id}
               title={item.description || item.name}
               className={`nextgen-nav-item ${isActive ? 'active' : ''}`}
               onClick={() => navigate(item.name)}
              >
               <ItemIcon size={14} />
               <span>{item.name}</span>
               {isActive && <span className="nav-active-dot" />}
              </button>
             )
            })}
           </div>
          )}
         </div>
        )
       })
      )}
     </nav>

     <div className="sidebar-foot">
      <button
       type="button"
       className={`nextgen-nav-item ${active === 'Theme / Icons' ? 'active' : ''}`}
       onClick={() => navigate('Theme / Icons')}
       title="Theme / Icons"
      >
       <Palette size={15} />
       {!collapsed && <span>Theme / Icons</span>}
       {active === 'Theme / Icons' && <span className="nav-active-dot" />}
      </button>
      <div className={`user-identity-card ${collapsed ? 'collapsed' : ''}`} title="Ratheesh Ramadasan (ratheesh.ramadasan@gmail.com)">
       <span className="user-avatar-circle">R</span>
       {!collapsed && (
        <div className="user-names-stack">
         <strong>Ratheesh Ramadasan</strong>
         <small>ratheesh.ramadasan@gmail.com</small>
        </div>
       )}
      </div>
     </div>
    </aside>

    <div className="nextgen-main-column">
     <header className="nextgen-topbar">
      <div className="topbar-left-cluster">


       {/* 1. Unified Customer Organization & Tenant Selector Pill */}
       <div className="topbar-hierarchy-pill" title={`Customer Organization: ${activeOrg.name} and Active Tenant`}>
        {activeOrg.logo_url ? (
          <img
            src={activeOrg.logo_url}
            alt={activeOrg.name}
            style={{
              width: 18,
              height: 18,
              objectFit: 'contain',
              borderRadius: 3,
            }}
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
            }}
          />
        ) : (
          <Building2 size={13} style={{ color: 'var(--accent, #BA9731)' }} />
        )}
        <select
          aria-label="Active customer organization selector"
          className="topbar-tenant-select"
          style={{ fontWeight: 600, color: 'var(--foreground)', maxWidth: 160 }}
          value={activeOrg.id || 'all'}
          onChange={e => {
            const orgId = e.target.value
            if (orgId === 'all') {
              const allOrg = { id: undefined, name: 'All Organizations', logo_url: undefined }
              setActiveOrg(allOrg)
              window.dispatchEvent(new CustomEvent('architectiq:org_changed', { detail: allOrg }))
            } else {
              const matched = platformOrganizations.find(o => o.id === orgId)
              if (matched) {
                const newActive = { id: matched.id, name: matched.name, logo_url: matched.logo_url }
                setActiveOrg(newActive)
                try {
                  localStorage.setItem('architectiq.active_org', JSON.stringify(newActive))
                } catch {}
                const matchingTenants = tenants.filter(t => t.organization_id === matched.id)
                if (matchingTenants.length > 0) {
                  const targetTenant = matchingTenants[0].id
                  setTenant(targetTenant)
                  setLiveNodes([])
                  setSelected(null)
                  sessionStorage.setItem(authStorage, JSON.stringify({ token, tenant: targetTenant }))
                }
                window.dispatchEvent(new CustomEvent('architectiq:org_changed', { detail: newActive }))
              }
            }
          }}
        >
          <option value="all" style={{ background: 'var(--card)', color: 'var(--foreground)' }}>All Organizations</option>
          {!platformOrganizations.some(o => o.name === activeOrg.name) && activeOrg.name !== 'All Organizations' && (
            <option value={activeOrg.id || 'initial-org'} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
              {activeOrg.name}
            </option>
          )}
          {platformOrganizations.map(o => (
            <option key={o.id} value={o.id} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
              {o.name}
            </option>
          ))}
        </select>
        <span className="topbar-sep">/</span>
        <select
          aria-label="Active tenant selector"
          className="topbar-tenant-select"
          value={tenant}
          onChange={e => {
            setTenant(e.target.value)
            setLiveNodes([])
            sessionStorage.setItem(authStorage, JSON.stringify({ token, tenant: e.target.value }))
          }}
        >
          {visibleTenants.map(t => (
            <option key={t.id} value={t.id} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
              {t.name}
            </option>
          ))}
        </select>
       </div>

       {/* 2. Environment Switcher Pill on Top */}
       <div className="topbar-env-wrapper" style={{ position: 'relative' }} ref={envDropdownRef}>
        <button
         className={`topbar-tenant-pill ${envDropdownOpen ? 'active' : ''}`}
         onClick={() => setEnvDropdownOpen(prev => !prev)}
         title="Configure & Switch Tenant Environment (DEV, TEST, UAT, CANARY, PROD)"
        >
         <span
           className="env-status-dot"
           style={{
             background:
               currentEnv === 'PROD'
                 ? '#EF4444'
                 : currentEnv === 'CANARY'
                 ? '#A855F7'
                 : currentEnv === 'UAT'
                 ? '#F59E0B'
                 : currentEnv === 'TEST'
                 ? '#0284C7'
                 : '#10B981',
             boxShadow: `0 0 8px ${
               currentEnv === 'PROD'
                 ? '#EF4444'
                 : currentEnv === 'CANARY'
                 ? '#A855F7'
                 : currentEnv === 'UAT'
                 ? '#F59E0B'
                 : currentEnv === 'TEST'
                 ? '#0284C7'
                 : '#10B981'
             }80`
           }}
         />
         <strong>{currentEnv}</strong>
         <span className="env-label">
           ({currentEnv === 'DEV' ? 'Development' : currentEnv === 'TEST' ? 'Testing' : currentEnv === 'CANARY' ? 'Canary' : currentEnv === 'UAT' ? 'UAT' : 'Production'})
         </span>
         <ChevronDown size={11} style={{ opacity: 0.6, transform: envDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
        </button>

        {envDropdownOpen && (
          <div
            className="topbar-env-dropdown"
            style={{
              position: 'absolute',
              top: 'calc(100% + 5px)',
              left: 0,
              minWidth: 260,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
              padding: '6px 0',
              zIndex: 10010,
              backdropFilter: 'blur(20px)',
              color: 'var(--foreground)'
            }}
          >
            <div
              style={{
                padding: '6px 14px 4px',
                fontSize: '0.62rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--muted-foreground)'
              }}
            >
              Switch Environment
            </div>
            {([
              { code: 'DEV', label: 'Development', desc: 'Isolated authoring & dev sandbox', color: '#10B981' },
              { code: 'TEST', label: 'Testing / QA', desc: 'Automated regression & verification', color: '#0284C7' },
              { code: 'UAT', label: 'UAT / Staging', desc: 'Pre-production staging mirror', color: '#F59E0B' },
              { code: 'CANARY', label: 'Canary / Dark Launch', desc: 'Progressive traffic routing', color: '#A855F7' },
              { code: 'PROD', label: 'Production', desc: 'Governed mission-critical runtime', color: '#EF4444' },
            ] as const).map(env => {
              const isSelected = currentEnv === env.code
              return (
                <div
                  key={env.code}
                  className="topbar-env-option"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 14px',
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(186, 151, 49, 0.14)' : 'transparent',
                    borderLeft: isSelected ? '3px solid var(--accent, #BA9731)' : '3px solid transparent',
                    transition: 'background 0.12s ease'
                  }}
                  onClick={() => {
                    setCurrentEnv(env.code)
                    setEnvDropdownOpen(false)
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: env.color,
                        boxShadow: `0 0 6px ${env.color}88`
                      }}
                    />
                    <div>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{env.code}</span>
                        <span style={{ fontSize: '0.67rem', fontWeight: 500, color: 'var(--muted-foreground)' }}>({env.label})</span>
                      </div>
                      <div style={{ fontSize: '0.62rem', color: 'var(--muted-foreground)' }}>{env.desc}</div>
                    </div>
                  </div>
                  {isSelected && <Check size={13} style={{ color: 'var(--accent, #BA9731)' }} />}
                </div>
              )
            })}
            <div style={{ height: 1, background: 'var(--border)', margin: '6px 0' }} />
            <div
              className="topbar-env-option"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 14px',
                cursor: 'pointer',
                fontSize: '0.7rem',
                color: 'var(--accent, #BA9731)',
                fontWeight: 600
              }}
              onClick={() => {
                setEnvDropdownOpen(false)
                setEnvModalOpen(true)
              }}
            >
              <Globe size={13} />
              <span>Configure Tenant &amp; Environment Policies...</span>
            </div>
          </div>
        )}
       </div>
      </div>

      <div style={{ flex: 1, maxWidth: 360, margin: '0 8px' }}>
       <button className="topbar-search-btn" onClick={() => setSearch(true)}>
        <Search size={14} style={{ opacity: 0.6 }} />
        <span>Search folders, jobs, artifacts...</span>
        <kbd>Ctrl K</kbd>
       </button>
      </div>

      <div className="topbar-right-cluster">
       {/* 3. User Identity & Role — Pure Text Visual (Name in Bold, Role unbold below User Name) */}
       <div className="topbar-user-profile-stack" title={`Signed in as Ratheesh Ramadasan (${currentUserRole})`}>
        <span className="topbar-user-name">Ratheesh Ramadasan</span>
        <div className="topbar-user-role-wrap">
          <select
            aria-label="Active Identity and Role Tier"
            className="topbar-user-role-select"
            value={currentUserRole}
            onChange={e => setCurrentUserRole(e.target.value)}
          >
            <option value="Tenant Admin">Tenant Admin</option>
            <option value="Org Admin">Org Admin</option>
            <option value="Tenant Specific Admin">Tenant Admin</option>
            <option value="Environment Specific Admin">Env Admin ({currentEnv})</option>
            <option value="AI Agent & Flow Architect">Flow Architect</option>
            <option value="Compliance Auditor">Auditor</option>
          </select>
          <ChevronDown size={9} className="role-dropdown-chevron" />
        </div>
       </div>

       {/* 3.5 Pair Agent Quick Action */}
       <button
         className="topbar-tool-btn"
         onClick={() => setShowDeviceActivateModal(true)}
         title="Pair or Authorize Desktop Capture Agent Workstation"
       >
        <KeyRound size={13} style={{ color: 'var(--accent, #BA9731)' }} />
        <span>Pair Agent</span>
       </button>

       {/* 4. Guide Menu on Top Bar */}
       <button
         className="topbar-tool-btn"
         onClick={() => setGuideModalOpen(true)}
         title="ArchitectIQ User & Architecture Guide"
       >
        <BookOpen size={13} style={{ color: 'var(--accent, #BA9731)' }} />
        <span>Guide</span>
       </button>

       {/* 5. Theme / Appearance Button */}
       <button
         className="topbar-tool-btn"
         onClick={() => navigate('Theme / Icons')}
         title="Personalize Theme & Appearance"
       >
        <Palette size={13} />
        <span>Theme</span>
       </button>

       <button className="topbar-icon-action" aria-label="Notifications" onClick={() => setNotification(v => !v)}>
        <Bell size={14} />
       </button>

       {/* 6. Sign Out Icon Button */}
       <button className="topbar-icon-action signout-icon-btn" aria-label="Sign out" title="Sign out" onClick={logout}>
        <LogOut size={13} />
       </button>
      </div>
     </header>

     {notification && (
      <div className="notification-panel glass">
       <strong>Notifications</strong>
       <p>No live notifications. Connect the backend to receive operational events.</p>
      </div>
     )}

     <main className="dashboard-page-shell">
      {active === 'Theme / Icons' && (
       <ThemeAppearanceStudio config={themeConfig} onChange={updateTheme} brandLogo={brandLogo} isDarkBackdrop={isDark} />
      )}

      {active === 'Dashboard' && (
       <>
        <section className="glass-card panel-padded" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
         <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.65rem', fontWeight: 800, color: 'var(--accent, #BA9731)', letterSpacing: '0.1em' }}>
           <span className="live-dot" /> YOUR INTELLIGENT WORKSPACE
          </div>
          <h1 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em', margin: '10px 0 6px', color: 'var(--foreground)' }}>
           Good to see you at <span style={{ color: 'var(--accent, #BA9731)' }}>ArchitectIQ.</span>
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem', margin: 0, maxWidth: 540, lineHeight: 1.6 }}>
           Design, orchestrate and govern enterprise automation in one connected command center.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
           <button className="primary-button" onClick={() => navigate('Explorer')}>
            <FolderKanban size={15} /> Open workspace <ArrowRight size={15} />
           </button>
           <button className="secondary-button" onClick={() => navigate('Flow Studio')}>
            <Workflow size={15} /> Explore Flow Studio
           </button>
          </div>
         </div>
         <div className="hero-visual" aria-hidden="true">
          <div className="visual-halo" />
          <div className="visual-center"><Sparkles size={43} /></div>
          <div className="visual-mini v-one"><Workflow size={21} /></div>
          <div className="visual-mini v-two"><Bot size={21} /></div>
          <div className="visual-mini v-three"><ShieldCheck size={21} /></div>
         </div>
        </section>

        <div className="enterprise-section-title">
         <div><span className="section-overline">COMMAND CENTER</span><h2>Workspace overview</h2></div>
         <span className="preview-pill"><span className="live-dot" /> Live Telemetry</span>
        </div>
        <div className="metrics-grid">
         {[
          { label: 'Active projects', value: summaryData ? String(summaryData.active_projects).padStart(2, '0') : '00', sub: `Across ${summaryData?.folders ?? 0} folders`, icon: Layers3 },
          { label: 'Queue throughput', value: hasRuns ? liveThroughput.toLocaleString() : '00', sub: hasRuns ? 'Durable state machine' : '0 active items', icon: ListTodo },
          { label: 'SLA Resilience', value: hasRuns ? `${overviewData?.sla_health_pct ?? 0}%` : 'N/A', sub: hasRuns ? (overviewData?.service_health || 'Operational') : 'No runs recorded', icon: Play },
          { label: 'Active Incidents', value: overviewData?.open_incidents ? String(Object.values(overviewData.open_incidents).reduce((a, b) => a + b, 0)).padStart(2, '0') : '00', sub: 'SEV tracking', icon: ClipboardCheck },
         ].map((m, i) => (
          <div className="metric-card glass" key={m.label}>
           <div className="metric-top"><span>{m.label}</span><m.icon size={19} /></div>
           <strong>{m.value}</strong>
           <small>{m.sub}</small>
           <div className={`metric-line metric-line-${i}`} />
          </div>
         ))}
        </div>

        <div className="analytics-grid">
         <section className="analytics-main glass">
          <div className="panel-head">
           <div><span className="section-overline">EXECUTION INTELLIGENCE</span><h3>Automation performance</h3><p className="analytics-subtitle">Live throughput across your automation landscape</p></div>
           <span className="preview-pill"><span className="live-dot" /> TELEMETRY</span>
          </div>
          <div className="analytics-highlight">
           <strong>{hasRuns ? liveThroughput.toLocaleString() : '00'}</strong>
           <span className="trend-up" style={{ opacity: hasRuns ? 1 : 0.6 }}>
            {hasRuns ? 'Active telemetry' : 'Idle'}
           </span>
           <small>{hasRuns ? 'Completed transactions (last 24h)' : 'No transactions recorded (last 24h)'}</small>
          </div>
          {hasRuns ? (
           <TrendChart />
          ) : (
           <div style={{ height: 225, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-main)', borderRadius: 12, margin: '16px 0' }}>
            <Activity size={32} style={{ opacity: 0.35, marginBottom: 8 }} />
            <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>No execution telemetry recorded</span>
            <span style={{ fontSize: '0.8rem', opacity: 0.7, marginTop: 4 }}>Deploy and run workflows to stream live performance throughput.</span>
           </div>
          )}
         </section>
         <section className="analytics-side glass">
          <div className="panel-head">
           <div><span className="section-overline">OPERATIONAL HEALTH</span><h3>Execution mix</h3></div>
           <span className="preview-pill"><span className="live-dot" /> LIVE</span>
          </div>
          {hasRuns ? (
           <>
            <div className="donut-chart">
             <div className="donut-hole">
              <strong>{overviewData?.sla_health_pct ?? 0}%</strong>
              <small>SLA Health</small>
             </div>
            </div>
            <div className="donut-legend">
             <span><i style={{ background: '#8e7bff' }} /> SLA Health <strong>{overviewData?.sla_health_pct ?? 0}%</strong></span>
             <span><i style={{ background: '#43d6c6' }} /> Health status <strong>{overviewData?.service_health || 'Operational'}</strong></span>
            </div>
           </>
          ) : (
           <div style={{ height: 245, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', textAlign: 'center', padding: '0 20px' }}>
            <div style={{ width: 110, height: 110, borderRadius: '50%', border: '4px dashed rgba(255,255,255,0.12)', display: 'grid', placeItems: 'center', marginBottom: 14 }}>
             <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-secondary)' }}>--</span>
            </div>
            <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>No execution data</strong>
            <small style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>SLA health metrics calculate automatically as workflows execute.</small>
           </div>
          )}
         </section>
        </div>

        <div className="dashboard-columns">
         <section className="workspace-panel glass">
          <div className="panel-head">
           <div><span className="section-overline">STRUCTURE</span><h3>Workspace explorer</h3></div>
           <button className="text-action" onClick={() => navigate('Explorer')}>Open explorer <ArrowRight size={15} /></button>
          </div>
          <div className="tree-wrap">
           {workspaceError && <p role="alert">{workspaceError}</p>}
           {!nodes.length && <p>No workspace resources found.</p>}
           {nodes.map(n => <TreeItem key={n.id} node={n} depth={0} expanded={treeOpen} toggle={toggle} selected={selected?.id || ''} select={select} />)}
          </div>
          <div className="panel-foot">Live tenant hierarchy</div>
         </section>

         <section className="workspace-panel glass">
          <div className="panel-head">
           <div><span className="section-overline">OPERATIONS</span><h3>Execution snapshot</h3></div>
           <span className="preview-pill"><span className="live-dot" /> LIVE</span>
          </div>
          <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
           <Play size={26} style={{ opacity: 0.35, marginBottom: 8 }} />
           <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 500 }}>No recent workflow executions</p>
           <p style={{ marginTop: 4, fontSize: '0.82rem' }}>Launch Flow Studio to design and run automated enterprise workflows.</p>
          </div>
          <div className="panel-foot">Tenant execution stream</div>
         </section>
        </div>

        <div className="enterprise-section-title">
         <div><span className="section-overline">BUILD &amp; ORCHESTRATE</span><h2>Launch a studio</h2></div>
        </div>
        <div className="launch-grid">
         {[
          { name: 'Flow Studio', icon: Workflow, desc: 'Visual workflow orchestration' },
          { name: 'Agent Builder', icon: Bot, desc: 'Governed AI agents & tools' },
          { name: 'Document Studio', icon: FileText, desc: 'Intelligent document processing' },
          { name: 'App Studio', icon: AppWindow, desc: 'Enterprise app experiences' },
          { name: 'Theme / Icons', icon: Palette, desc: 'Personalize ArchitectIQ appearance' },
          { name: 'Governance', icon: ShieldCheck, desc: 'Policies, risks & controls' },
         ].map(({ name, icon: Icon, desc }) => (
          <button className="launch-card glass" key={name} onClick={() => navigate(name)}>
           <span className="launch-icon"><Icon size={23} /></span>
           <strong>{name}</strong>
           <small>{desc}</small>
           <ArrowRight className="launch-arrow" size={17} />
          </button>
         ))}
        </div>
       </>
      )}

      {active === 'Artifacts Registry' && (
       <ArtifactsRegistryStudio
        token={token}
        tenant={tenant}
        tenantName={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
        currentEnv={currentEnv}
       />
      )}

      {isKnowledgeStudio && (
       <KnowledgeStudio
        token={token}
        tenant={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
        currentEnv={currentEnv}
       />
      )}

      {isTestStudio && (
       <TestStudio
        token={token}
        tenant={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
        currentEnv={currentEnv}
       />
      )}

      {isDeploymentReleasesStudio && (
       <DeploymentReleasesStudio
        token={token}
        tenant={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
        currentEnv={currentEnv}
       />
      )}

      {isTenantEnvs && (
       <EnvironmentTenantModal
        isOpen={true}
        onClose={() => navigate('Workspaces & Folders')}
        currentEnv={currentEnv}
        onSelectEnv={setCurrentEnv}
        currentTenantId={tenant}
        tenants={tenants}
        onSelectTenant={(id) => {
          setTenant(id);
          setLiveNodes([]);
          sessionStorage.setItem(authStorage, JSON.stringify({ token, tenant: id }));
        }}
        userRole={currentUserRole}
       />
      )}

      {isFoldersStudio && (
       <ManageFoldersStudio
        token={token}
        tenant={tenant}
        tenantName={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
        tenants={tenants}
        onSelectTenant={(id) => {
          setTenant(id);
          setLiveNodes([]);
          sessionStorage.setItem(authStorage, JSON.stringify({ token, tenant: id }));
        }}
        onOpenNewTenant={() => setNewTenantModal(true)}
        currentEnv={currentEnv}
        onSelectEnv={setCurrentEnv}
        onOpenProject={(projectId: string, studioId?: string, project?: any) => {
          const resolvedStudioId = sidebarNameToStudioId(studioId || 'flow') || 'flow'
          const studioName = studioIdToSidebarName(resolvedStudioId)
          const projObj = project || { id: projectId, name: 'Workflow Project', kind: 'project' }
          setSelected({ id: projectId, name: projObj.name, kind: 'project' } as any)
          navigate(studioName)
          setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent('architectiq:open_project_for_editing', {
                detail: {
                  project: projObj,
                  studioId: resolvedStudioId,
                },
              })
            )
          }, 50)
        }}
        onUnauthorized={unauthorized}
        onChanged={changed}
       />
      )}

      {isTenantAppsStudio && (
       <TenantApplicationsStudio
        initialTab={active === 'General Settings' ? 'general' : 'apps'}
        currentEnv={currentEnv}
        tenantName={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
       />
      )}

      {isIamStudio && (
       <IamRolesStudio
        initialTab={
          active === 'Build Custom Role' ? 'builder' :
          active === 'Permission Matrix' ? 'matrix' :
          active === 'Segregation of Duties' ? 'sod' : 'roles'
        }
        currentEnv={currentEnv}
        tenantName={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
       />
      )}

      {isAccessDirectoryStudio && (
       <AccessDirectoryStudio
        initialTab={
          active === 'Identity Providers' ? 'security' :
          active === 'Map IdP Groups' ? 'mappings' :
          active === 'User Directory' ? 'users' :
          active === 'Pending Approvals' ? 'approvals' : 'groups'
        }
        currentEnv={currentEnv}
        tenantName={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
       />
      )}

      {isTenantIntegrationsStudio && (
       <TenantIntegrationsStudio
        initialTab={
          active === 'Bot Agents' ? 'bots' :
          active === 'Code Repositories' ? 'repos' :
          active === 'API & Webhooks' ? 'webhooks' : 'systems'
        }
        currentEnv={currentEnv}
        tenantName={tenants.find(t => t.id === tenant)?.name || 'Citibank'}
       />
      )}

      {isAssetManagement && (
       <AssetManagementStudio
        token={token}
        tenant={tenants.find(t => t.id === tenant)?.name || tenant}
        currentEnv={currentEnv}
       />
      )}

      {isExplorer && <WorkspaceLive view={active} token={token} tenant={tenant} tenantName={tenants.find(t => t.id === tenant)?.name || 'Workspace'} onUnauthorized={unauthorized} onChanged={changed} />}
      {isDesignStudio && (
        <UniversalDesignerShell
          token={token}
          tenant={tenant}
          tenantName={tenants.find(t => t.id === tenant)?.name || tenant}
          currentEnv={currentEnv}
          initialStudioId={sidebarNameToStudioId(active) || 'flow'}
          initialProjectId={selected?.kind === 'project' ? selected.id : undefined}
          initialProjectName={selected?.kind === 'project' ? selected.name : undefined}
          onNavigateStudio={(studioId) => {
            const sidebar = studioIdToSidebarName(studioId)
            if (sidebar) {
              navigate(sidebar)
            }
          }}
        />
      )}
      {active === 'Application Registry' && (
        <ApplicationRegistry
          tenantId={tenant}
          currentEnv={currentEnv}
          activeFolderId={selected?.kind === 'folder' ? selected.id : undefined}
          activeProjectId={selected?.kind === 'project' ? selected.id : undefined}
        />
      )}
      {isDataService && (
        <DataServiceStudio
          token={token}
          tenant={tenants.find((t) => t.id === tenant)?.name || 'Citibank Global'}
          currentEnv={currentEnv}
        />
      )}
      {isMailManagement && (
        <MailManagementStudio
          token={token}
          tenant={tenants.find((t) => t.id === tenant)?.name || 'Citibank Global'}
          currentEnv={currentEnv}
        />
      )}
      {active === 'Process Capture Administration' && (
        <ProcessCaptureAdmin
          token={token}
          tenant={tenants.find(t => t.id === tenant) || null}
          currentEnv={currentEnv}
        />
      )}
      {isJobsOperations && (
       <JobsMonitor token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />
      )}
      {isApprovalsInbox && <ApprovalsInbox token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />}
      {isObservability && (
       <ObservabilityConsole token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />
      )}
      {isGovernance && <GovernanceConsole token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />}
      {isAuditViewer && <ActivityAuditViewer token={token} tenant={tenant} projectId={selected?.kind === 'project' ? selected.id : undefined} />}
      {isAdministration && (
        <OrganizationTenantStudio
          token={token}
          tenant={tenant}
          activeTab={active}
          currentEnv={currentEnv}
          onNavigate={(target) => navigate(target)}
          onSelectTenant={(id) => {
            setTenant(id)
            setLiveNodes([])
            sessionStorage.setItem(authStorage, JSON.stringify({ token, tenant: id }))
          }}
        />
      )}
      {isPlatformControlCenter && (
       <PlatformControlCenterStudio
        token={token}
        initialTab={
          active === 'Infrastructure Inventory' ? 'infrastructure' :
          active === 'Platform Configuration & Flags' ? 'diagnostics' :
          'dashboard'
        }
       />
      )}

      {studio &&
       !isFoldersStudio &&
       !isArtifactsStudio &&
       !isKnowledgeStudio &&
       !isTestStudio &&
       !isDeploymentReleasesStudio &&
       !isTenantAppsStudio &&
       !isIamStudio &&
       !isAccessDirectoryStudio &&
       !isTenantIntegrationsStudio &&
       !isAssetManagement &&
       !isJobsOperations &&
       !isApprovalsInbox &&
       !isObservability &&
       !isGovernance &&
       !isAuditViewer &&
       !isPlatformControlCenter &&
       !isAdministration &&
       !isPlatformMgmt &&
       !isTenantMgmt &&
       !isDesignStudio &&
       active !== 'Process Capture Administration' &&
       active !== 'Theme / Icons' &&
       active !== 'Dashboard' && (
       <>
        <div className="page-heading">
         <div>
          <span className="section-overline">ARCHITECTIQ MODULE</span>
          <h1>{active}</h1>
          <p>Enterprise orchestration, governance, and operational visibility.</p>
         </div>
         <span className="preview-pill"><span className="live-dot" /> LIVE ARCHITECTIQ</span>
        </div>
        <div className="module-layout">
         <section className="workspace-panel glass module-primary">
          <div className="module-toolbar">
           <span className="module-breadcrumb">ArchitectIQ / {active}</span>
           <div>
            <button className="tool-button" onClick={() => setSearch(true)}><Search size={15} /> Find</button>
            <button className="tool-button" onClick={() => navigate('Theme / Icons')}><Palette size={15} /> Appearance</button>
           </div>
          </div>
          <div className="module-canvas">
           <div className="canvas-decoration"><div /><div /><div /></div>
           <span className="module-emblem">{(() => { const Icon = flatLinks.find(n => n.name === active)?.icon || Command; return <Icon size={37} /> })()}</span>
           <h2>{active} workspace</h2>
           <p>Full ArchitectIQ framework active. Real-time telemetry, execution tracking, and tenant isolation enabled.</p>
           <button className="secondary-button" onClick={() => navigate('Explorer')}><FolderKanban size={17} /> Browse workspace</button>
          </div>
         </section>
         <aside className="workspace-panel glass module-side">
          <div className="panel-head"><h3>Workspace details</h3><MoreHorizontal size={18} /></div>
          <div className="detail-line"><span>Status</span><strong>Active</strong></div>
          <div className="detail-line"><span>Theme</span><strong>{themeConfig.activeTheme}</strong></div>
          <div className="detail-line"><span>Typography</span><strong>{themeConfig.activeFont}</strong></div>
          <div className="detail-line"><span>Density</span><strong>{themeConfig.activeTextSize}</strong></div>
          <div className="notice-box"><ShieldCheck size={18} /> Enterprise policy enforcement &amp; tenant security active.</div>
         </aside>
        </div>
       </>
      )}
     </main>
     <footer className="nextgen-footer">
      <div className="footer-left">
       <img src={brandShield} alt="ArchitectIQ" className="footer-logo-img" />
       <strong className="footer-tool-name">ArchitectIQ</strong>
       <span className="footer-sep">|</span>
       <span className="footer-copyright">© 2026 Ratheesh Technology Ltd. All rights reserved.</span>
      </div>
      <div className="footer-right">
       <button className="footer-nav-link" onClick={() => setFooterModalTab('about')}>About</button>
       <span className="footer-dot">•</span>
       <button className="footer-nav-link" onClick={() => setFooterModalTab('roadmap')}>Roadmap</button>
       <span className="footer-dot">•</span>
       <button className="footer-nav-link" onClick={() => setFooterModalTab('contact')}>Contact</button>
      </div>
     </footer>
    </div>
   </div>

   {search && (
    <div className="search-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setSearch(false) }}>
     <div className="search-dialog glass" role="dialog" aria-modal="true" aria-label="Search navigation">
      <div className="search-input-wrap">
       <Search size={21} />
       <input autoFocus aria-label="Search studios and pages" placeholder="Search jobs, logs, studios and pages..." value={query} onChange={e => setQuery(e.target.value)} />
       <button className="escape-key" onClick={() => setSearch(false)}>ESC</button>
      </div>
      <div className="search-results">
       {matches.length ? matches.map(({ name, icon: Icon }) => (
        <button key={name} onClick={() => navigate(name)}>
         <Icon size={18} />{name}<ArrowRight size={16} />
        </button>
       )) : <p>No matching pages found.</p>}
      </div>
      <div className="search-footer">ArchitectIQ Enterprise Workspace</div>
     </div>
    </div>
   )}

   {newTenantModal && (
    <div className="search-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setNewTenantModal(false) }}>
     <div className="search-dialog glass" style={{ maxWidth: 440, padding: 24 }} role="dialog" aria-modal="true" aria-label="Create New Tenant">
      <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>Create New Tenant</h2>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>Add an isolated tenant organization to your ArchitectIQ workspace.</p>
      <form onSubmit={handleCreateTenant}>
       <label style={{ display: 'block', marginBottom: 12, fontSize: '0.85rem' }}>
        Tenant Name
        <input
         style={{ width: '100%', marginTop: 6, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'inherit', boxSizing: 'border-box' }}
         autoFocus
         required
         placeholder="e.g. Citibank North America"
         value={newTenantName}
         onChange={e => setNewTenantName(e.target.value)}
        />
       </label>
       {tenantCreateError && <p role="alert" style={{ color: '#ff8c9b', fontSize: '0.85rem' }}>{tenantCreateError}</p>}
       <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
        <button type="button" className="secondary-button" onClick={() => setNewTenantModal(false)}>Cancel</button>
        <button type="submit" className="primary-button" disabled={tenantCreating}>{tenantCreating ? 'Creating…' : 'Create Tenant'}</button>
       </div>
      </form>
     </div>
    </div>
   )}

   {showDeviceActivateModal && (
    <div className="search-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setShowDeviceActivateModal(false) }}>
     <div className="search-dialog glass" style={{ maxWidth: 460, padding: 24, border: '1px solid var(--accent, #BA9731)' }} role="dialog" aria-modal="true" aria-label="Authorize Capture Agent">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
       <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <KeyRound size={20} color="var(--accent, #BA9731)" />
        <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 700 }}>Authorize Capture Agent</h2>
       </div>
       <button onClick={() => setShowDeviceActivateModal(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
      </div>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
       Confirm and bind this desktop workstation to your current organization tenant (<strong>{tenants.find(t => t.id === tenant)?.name || 'Citibank Global'}</strong>).
      </p>

      {activateSuccessMsg ? (
       <div style={{ padding: '14px 16px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10B981', borderRadius: 8, color: '#34D399', fontSize: '0.85rem', textAlign: 'center', marginBottom: 12 }}>
        ✅ {activateSuccessMsg}
       </div>
      ) : (
       <form onSubmit={handleAuthorizeEndpoint}>
        <label style={{ display: 'block', marginBottom: 16, fontSize: '0.82rem' }}>
         Workstation Activation Code (RFC 8628)
         <input
          style={{ width: '100%', marginTop: 6, padding: '10px 12px', borderRadius: 8, border: '2px solid var(--accent, #BA9731)', background: 'var(--bg-input)', color: 'var(--accent, #BA9731)', fontFamily: 'var(--font-mono)', fontSize: '1.3rem', fontWeight: 'bold', letterSpacing: '2px', textAlign: 'center', boxSizing: 'border-box' }}
          autoFocus
          required
          maxLength={9}
          placeholder="ABCD-EFGH"
          value={deviceActivationCode}
          onChange={e => setDeviceActivationCode(e.target.value.toUpperCase())}
         />
        </label>
        {activateErrorMsg && <p role="alert" style={{ color: '#ff8c9b', fontSize: '0.82rem', marginBottom: 12 }}>{activateErrorMsg}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
         <button type="button" className="secondary-button" onClick={() => setShowDeviceActivateModal(false)}>Cancel</button>
         <button type="submit" className="primary-button" disabled={activatingDevice || !deviceActivationCode.trim()}>
          {activatingDevice ? 'Authorizing…' : 'Authorize Workstation Now'}
         </button>
        </div>
       </form>
      )}
     </div>
    </div>
   )}

   <EnvironmentTenantModal
    isOpen={envModalOpen}
    onClose={() => setEnvModalOpen(false)}
    currentEnv={currentEnv}
    onSelectEnv={setCurrentEnv}
    currentTenantId={tenant}
    tenants={tenants}
    onSelectTenant={(id) => {
      setTenant(id);
      setLiveNodes([]);
      sessionStorage.setItem(authStorage, JSON.stringify({ token, tenant: id }));
    }}
    userRole={currentUserRole}
   />

   <GuideModal
    isOpen={guideModalOpen}
    onClose={() => setGuideModalOpen(false)}
   />

   <FooterInfoModal
    isOpen={footerModalTab !== null}
    initialTab={footerModalTab || 'about'}
    onClose={() => setFooterModalTab(null)}
    brandShield={brandShield}
   />
  </div>
 )
}

export default App
