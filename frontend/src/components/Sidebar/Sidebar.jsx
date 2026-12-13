import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, FileSearch, Star, 
  Calendar, Tags, BarChart3, History,
  Shield, User, BriefcaseBusiness, LogOut, X
} from 'lucide-react';

const Sidebar = ({ isCollapsed, onClose }) => {
  const navigate = useNavigate();

  // --- LOGOUT FUNCTION ---
  const handleSignOut = () => {
    const currentRole = localStorage.getItem('role');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    localStorage.removeItem('hr_profile_avatar');
    localStorage.removeItem('student_profile_avatar');
    navigate(currentRole === 'hr' ? '/login-hr' : '/login-candidate');
  };

  const role = localStorage.getItem('role');

  const menuItems = role === 'hr' ? [
    { 
      section: "MAIN", 
      items: [
        { name: "Dashboard", icon: <LayoutDashboard size={18} />, path: "/dashboard" },
        { name: "Job Openings", icon: <BriefcaseBusiness size={18} />, path: "/jobopening" },
        { name: "Candidates", icon: <Users size={18} />, path: "/candidates" },
        { name: "Resume Analytics", icon: <BarChart3 size={18} />, path: "/resume-analysis" },
      ]
    },
    { 
      section: "MANAGE", 
      items: [
        { name: "Interviews", icon: <Calendar size={18} />, path: "/interviews" }, 
        { name: "Job Recommendations", icon: <Star size={18} />, path: "/job-recommendations" },
        { name: "Profile", icon: <User size={18} />, path: "/profile" },
        { name: "Admin Panel", icon: <Shield size={18} />, path: "/admin-panel" },
      ]
    },
    { 
      section: "REPORTS", 
      items: [
        { name: "Skills & Tags", icon: <Tags size={18} />, path: "/skills-tags" },
        { name: "Activity Log", icon: <History size={18} />, path: "/activity-log" },
      ]
    }
  ] : [
    { 
      section: "MAIN", 
      items: [
        { name: "Dashboard", icon: <LayoutDashboard size={18} />, path: "/dashboard" },
        { name: "Resume Upload", icon: <FileSearch size={18} />, path: "/resume-upload" },
        { name: "Resume Analysis", icon: <BarChart3 size={18} />, path: "/resume-analysis" },
        { name: "My Applications", icon: <BriefcaseBusiness size={18} />, path: "/applications" },
        { name: "Saved Jobs", icon: <Star size={18} />, path: "/saved-jobs" },
      ]
    },
    { 
      section: "LEARNING & PREP", 
      items: [
        { name: "Interview Prep", icon: <Calendar size={18} />, path: "/interviews" }, 
        { name: "Job Recommendations", icon: <Star size={18} />, path: "/job-recommendations" },
        { name: "Profile", icon: <User size={18} />, path: "/profile" },
      ]
    }
  ];

  return (
    <div className={`bg-white h-full flex flex-col p-4 text-slate-500 border-r border-slate-100 z-50 shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-all duration-300 flex-shrink-0 ${isCollapsed ? 'w-20' : 'w-64'}`}>
      
      {/* Logo Section */}
      <div className="flex items-center justify-between px-2 mb-6 lg:mb-10 mt-1 lg:mt-2 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/smarthire-logo.png"
            alt="SmartHire Logo"
            className="w-10 h-10 rounded-[12px] shadow-md shadow-indigo-100 flex-shrink-0 object-contain"
          />
          {!isCollapsed && (
            <span className="text-slate-900 font-black text-2xl tracking-tighter">
              SmartHire
            </span>
          )}
        </div>
        
        {/* Mobile/Tablet Close Button */}
        {onClose && (
          <button 
            onClick={onClose}
            className="lg:hidden p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-6 lg:space-y-7 pr-2 custom-scrollbar">
        {menuItems.map((group, idx) => (
          <div key={idx}>
            {!isCollapsed && (
              <p className="text-[11px] font-black text-slate-700 mb-4 px-4 tracking-[0.15em] uppercase">
                {group.section}
              </p>
            )}
            <div className="space-y-1.5">
              {group.items.map((item, i) => (
                <NavLink
                  key={i}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) => 
                    `flex items-center gap-3 px-4 py-3 rounded-[16px] cursor-pointer transition-all duration-300 group ${
                      isActive 
                      ? "bg-blue-50 text-blue-600 shadow-sm font-bold" 
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                    } ${isCollapsed ? "justify-center px-2" : ""}`
                  }
                >
                  <span className="transition-transform duration-300 group-hover:scale-110 flex-shrink-0">
                    {item.icon}
                  </span>
                  {!isCollapsed && <span className="text-[13px] font-bold tracking-tight">{item.name}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* --- SIGN OUT SECTION --- */}
      <div className="mt-auto pt-3 border-t border-slate-100 flex-shrink-0">
        <button 
          onClick={handleSignOut}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-[16px] text-red-500 hover:bg-red-50 transition-all duration-300 group ${isCollapsed ? "justify-center px-2" : ""}`}
        >
          <span className="group-hover:scale-110 transition-transform duration-300 flex-shrink-0">
            <LogOut size={18} />
          </span>
          {!isCollapsed && <span className="text-[13px] font-bold tracking-tight">Sign Out</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;