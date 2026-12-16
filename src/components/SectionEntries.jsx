import { useEffect } from 'react';
import { watchSectionEntries } from '../utils/sectionEntry';

export default function SectionEntries({ watchKey = '' }) {
  useEffect(() => watchSectionEntries(), [watchKey]);
  return null;
}
