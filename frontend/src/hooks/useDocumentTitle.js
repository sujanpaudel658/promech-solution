import { useEffect } from 'react';

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ProMech Solutions` : 'ProMech Solutions | Cameras, Audio & Tech Accessories';
  }, [title]);
}
