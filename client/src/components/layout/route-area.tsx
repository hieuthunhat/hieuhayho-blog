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

    return () => {
      delete dataset.area;
      delete dataset.layout;
    };
  }, [pathname]);

  return null;
}
