import { useState, useEffect, useMemo } from 'react';
import { fetchRisk } from '../services/api';

export function usePredictions() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPredictions() {
      setLoading(true);
      const data = await fetchRisk();
      setPredictions(data);
      setLoading(false);
    }
    loadPredictions();
  }, []);

  const highestRiskStation = useMemo(() => {
    if (predictions.length === 0) return null;
    return [...predictions].sort((a, b) => {
      const riskA = parseFloat(a.overload_risk || a.avg_risk) || 0;
      const riskB = parseFloat(b.overload_risk || b.avg_risk) || 0;
      return riskB - riskA;
    })[0];
  }, [predictions]);

  return {
    predictions,
    loading,
    highestRiskStation
  };
}
