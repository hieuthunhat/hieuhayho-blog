import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function RouteArea(): null {
  const { pathname } = useLocation();

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (pathname.startsWith('/admin')) {
      dataset.area = 'admin';
    } else {
      delete dataset.area;
    }
    if (pathname === '/' || pathname.startsWith('/admin/posts/')) {
      dataset.layout = 'full';
    } else {
      delete dataset.layout;
    }
    // Home's nav floats over the full-bleed greeting instead of taking a row.
    if (pathname === '/') dataset.page = 'home';
    else delete dataset.page;

    return () => {
      delete dataset.area;
      delete dataset.layout;
      delete dataset.page;
    };
  }, [pathname]);

  return null;
}
