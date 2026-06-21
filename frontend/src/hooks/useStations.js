import { useState, useEffect, useMemo } from 'react';
import { fetchStations, fetchAllocations } from '../services/api';

export function useStations() {
  const [stations, setStations] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [allocationFilter, setAllocationFilter] = useState('All'); // 'All', 'ALLOCATED', 'ESCALATION_REQUIRED'

  useEffect(() => {
    async function loadStationsAndAllocations() {
      setLoading(true);
      const [stationData, allocationData] = await Promise.all([
        fetchStations(),
        fetchAllocations()
      ]);
      setStations(stationData);
      setAllocations(allocationData);
      if (stationData.length > 0) {
        setSelectedStation(stationData[0]);
      }
      setLoading(false);
    }
    loadStationsAndAllocations();
  }, []);

  const filteredStations = useMemo(() => {
    if (!searchQuery.trim()) return stations;
    const q = searchQuery.toLowerCase();
    return stations.filter(s => s.police_station.toLowerCase().includes(q));
  }, [stations, searchQuery]);

  const filteredAllocations = useMemo(() => {
    if (allocationFilter === 'All') return allocations;
    return allocations.filter(a => a.status === allocationFilter);
  }, [allocations, allocationFilter]);

  const overloadedStations = useMemo(() => {
    return stations.filter(s => parseFloat(s.demand_pressure) > 0.75);
  }, [stations]);

  const capableBackupStations = useMemo(() => {
    return stations.filter(s => {
      const pressure = parseFloat(s.demand_pressure) || 0;
      const spareOfficers = parseInt(s.spare_officers) || 0;
      const spareTrucks = parseInt(s.spare_trucks) || 0;
      return pressure <= 0.75 && (spareOfficers > 0 || spareTrucks > 0);
    });
  }, [stations]);

  return {
    stations,
    filteredStations,
    allocations,
    filteredAllocations,
    selectedStation,
    setSelectedStation,
    overloadedStations,
    capableBackupStations,
    loading,
    searchQuery,
    setSearchQuery,
    allocationFilter,
    setAllocationFilter
  };
}
