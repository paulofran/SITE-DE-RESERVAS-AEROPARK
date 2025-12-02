import { useState, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, X, AlertCircle, ExternalLink } from "lucide-react";
import { getCurrentPrices, updatePrices } from '@/utils/parkingCalculator';
import { toast } from 'sonner';
import { Alert, AlertDescription } from "@/components/ui/alert";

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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCurrentPrices = () => {
      try {
        const currentPrices = getCurrentPrices();
        setPrices(currentPrices);
        setError(null);
        setInitialLoad(false);
      } catch (err) {
        console.error('Erro ao carregar preços:', err);
        setError('Falha ao carregar preços atuais');
        setInitialLoad(false);
      }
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
      setError(null);
      
      await updatePrices(prices);
      toast.success('Preços atualizados com sucesso!');
      onClose();
    } catch (error: any) {
      console.error('Failed to update prices:', error);
      
      // Verificar se é erro de tabela não encontrada
      if (error?.message?.includes('does not exist') || 
          error?.message?.includes('precos_estacionamento') ||
          error?.code === 'PGRST116' ||
          error?.code === '42P01') {
        setError('tabela_nao_existe');
      } else {
        setError('Falha ao atualizar preços. Verifique a conexão com o banco de dados.');
      }
      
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
        
        {error === 'tabela_nao_existe' && (
          <Alert className="mb-4 border-orange-200 bg-orange-50">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <div className="space-y-2">
                <p className="font-medium">Tabela de preços não encontrada no banco de dados</p>
                <p className="text-sm">
                  É necessário criar a tabela <code className="bg-orange-100 px-1 rounded">precos_estacionamento</code> no Supabase.
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-2"
                  onClick={() => window.open('https://supabase.com/dashboard/project/wblqhbhpxilmmjweehzg/sql', '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Abrir SQL Editor
                </Button>
                <p className="text-xs text-orange-600 mt-1">
                  Consulte o arquivo <code>INSTRUCOES_TABELA_PRECOS.md</code> para instruções detalhadas.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        )}
        
        {error && error !== 'tabela_nao_existe' && (
          <Alert className="mb-4 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}
        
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
                    disabled={error === 'tabela_nao_existe'}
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
                    disabled={error === 'tabela_nao_existe'}
                  />
                </div>
              </div>
            </div>
          ))}
          
          <Button 
            onClick={handleSubmit} 
            className="w-full"
            disabled={loading || error === 'tabela_nao_existe'}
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
          
          {error !== 'tabela_nao_existe' && (
            <div className="text-xs text-gray-500 text-center">
              <p>💡 Dica: Os preços são salvos como histórico. Cada alteração cria um novo registro.</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default PriceAdjustmentPanel;
