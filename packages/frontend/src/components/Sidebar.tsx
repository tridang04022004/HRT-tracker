import React from 'react';
import { NavLink } from 'react-router-dom';
import { Pill, Book, Mic, Link as LinkIcon, List, Flower2, User } from 'lucide-react';

const NAV_ITEMS = [
  { path: '/hrt',         icon: <Pill size={18} />, label: 'HRT Tracker' },
  { path: '/journal',     icon: <Book size={18} />, label: 'Journal' },
  { path: '/voice',       icon: <Mic size={18} />, label: 'Voice Pitch' },
  { path: '/resources',   icon: <LinkIcon size={18} />, label: 'Resources' },
  { path: '/collections', icon: <List size={18} />, label: 'Collections' },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span style={{ color: 'var(--color-pink)' }}><Flower2 size={24} /></span>
        <span className="sidebar-logo-text">Dashboard</span>
      </div>

      <nav className="sidebar-nav" style={{ flex: 1 }}>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              'sidebar-item' + (isActive ? ' sidebar-item--active' : '')
            }
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <nav className="sidebar-nav" style={{ marginTop: 'auto', borderTop: '1px solid var(--color-border-soft)', paddingTop: 12 }}>
        <NavLink
          to="/user-references"
          className={({ isActive }) =>
            'sidebar-item' + (isActive ? ' sidebar-item--active' : '')
          }
        >
          <span className="sidebar-icon"><User size={18} /></span>
          <span className="sidebar-label">User references</span>
        </NavLink>
      </nav>
    </aside>
  );
}
