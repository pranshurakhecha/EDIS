import { useState, useEffect, useMemo } from 'react';
import { fetchHotspots } from '../services/api';

export function useHotspots() {
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedHotspot, setSelectedHotspot] = useState(null);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All'); // 'All', 'P1', 'P2', 'P3', 'P4'
  const [stationFilter, setStationFilter] = useState('All');
  const [actionFilter, setActionFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Impact'); // 'Impact', 'Violations', 'Priority'
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    async function loadHotspots() {
      setLoading(true);
      const data = await fetchHotspots();
      setHotspots(data);
      if (data.length > 0) {
        setSelectedHotspot(data[0]);
      }
      setLoading(false);
    }
    loadHotspots();
  }, []);

  // Filtered & Sorted Hotspots
  const filteredHotspots = useMemo(() => {
    let result = [...hotspots];

    // Priority filter
    if (priorityFilter !== 'All') {
      result = result.filter(h => h.priority === priorityFilter);
    }

    // Station filter
    if (stationFilter !== 'All') {
      result = result.filter(h => h.police_station === stationFilter);
    }

    // Action filter
    if (actionFilter !== 'All') {
      result = result.filter(h => h.recommended_action === actionFilter);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        h =>
          h.police_station.toLowerCase().includes(q) ||
          h.recommended_action.toLowerCase().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'Impact') {
        const impA = parseFloat(a.parking_impact_score || a.impact_score || a.intelligence_score) || 0;
        const impB = parseFloat(b.parking_impact_score || b.impact_score || b.intelligence_score) || 0;
        return impB - impA;
      }
      if (sortBy === 'Violations') {
        const vA = parseInt(a.violation_count) || 0;
        const vB = parseInt(b.violation_count) || 0;
        return vB - vA;
      }
      if (sortBy === 'Priority') {
        // P1 < P2 < P3 < P4 lexicographically, we want P1 first
        return a.priority.localeCompare(b.priority);
      }
      return 0;
    });

    return result;
  }, [hotspots, searchQuery, priorityFilter, stationFilter, actionFilter, sortBy]);

  // Paginated Hotspots
  const paginatedHotspots = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredHotspots.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredHotspots, currentPage]);

  const totalPages = Math.ceil(filteredHotspots.length / itemsPerPage);

  // Set page to 1 on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, priorityFilter, stationFilter, actionFilter, sortBy]);

  return {
    hotspots,
    filteredHotspots,
    paginatedHotspots,
    selectedHotspot,
    setSelectedHotspot,
    loading,
    searchQuery,
    setSearchQuery,
    priorityFilter,
    setPriorityFilter,
    stationFilter,
    setStationFilter,
    actionFilter,
    setActionFilter,
    sortBy,
    setSortBy,
    currentPage,
    setCurrentPage,
    totalPages,
    itemsPerPage
  };
}
