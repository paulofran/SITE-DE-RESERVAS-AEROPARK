import { useState, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, X } from "lucide-react";
import { getCurrentPrices, updatePrices } from '@/utils/parkingCalculator';
import { toast } from 'sonner';

interface PriceType {
  daily: number;
  weekly: number;
}

type PricesState = Record<'galpao' | 'coberta' | 'descoberta', PriceType>;

interface PriceAdjustmentPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const PriceAdjustmentPanel = ({ isOpen, onClose }: PriceAdjustmentPanelProps) => {
  const [prices, setPrices] = useState<PricesState>({
    galpao: { daily: 0, weekly: 0 },
    coberta: { daily: 0, weekly: 0 },
    descoberta: { daily: 0, weekly: 0 }
  });
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    const loadCurrentPrices = () => {
      const currentPrices = getCurrentPrices();
      setPrices(currentPrices);
      setInitialLoad(false);
    };
    
    loadCurrentPrices();
  }, []);

  const handlePriceChange = (
    spotType: keyof PricesState, 
    rateType: keyof PriceType, 
    value: string
  ) => {
    const numValue = parseFloat(value) || 0;
    
    setPrices(prev => ({
      ...prev,
      [spotType]: {
        ...prev[spotType],
        [rateType]: numValue
      }
    }));
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      await updatePrices(prices);
      toast.success('Preços atualizados com sucesso!');
      onClose();
    } catch (error) {
      console.error('Failed to update prices:', error);
      toast.error('Falha ao atualizar preços');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  if (initialLoad) {
    return (
      <div className="fixed inset-0 bg-black/50 flex justify-center items-center p-4">
        <Card className="w-full max-w-lg p-6">
          <div className="flex justify-center items-center">
            <Loader2 className="h-6 w-6 animate-spin text-aeropark-primary" />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center p-4">
      <Card className="w-full max-w-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium">Ajuste de Preços</h3>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="space-y-6">
          {Object.entries(prices).map(([spotType, rates]) => (
            <div key={spotType} className="space-y-3">
              <h4 className="font-medium capitalize">{spotType}</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Diária (R$)</Label>
                  <Input 
                    type="number" 
                    step="0.01"
                    min="0"
                    value={rates.daily}
                    onChange={(e) => handlePriceChange(
                      spotType as keyof PricesState, 
                      'daily', 
                      e.target.value
                    )}
                  />
                </div>
                <div>
                  <Label>Semanal (R$)</Label>
                  <Input 
                    type="number" 
                    step="0.01"
                    min="0"
                    value={rates.weekly}
                    onChange={(e) => handlePriceChange(
                      spotType as keyof PricesState, 
                      'weekly', 
                      e.target.value
                    )}
                  />
                </div>
              </div>
            </div>
          ))}
          
          <Button 
            onClick={handleSubmit} 
            className="w-full"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Atualizando...
              </>
            ) : (
              'Atualizar Preços'
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default PriceAdjustmentPanel;
