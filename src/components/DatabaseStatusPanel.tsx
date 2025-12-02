import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, AlertCircle, ExternalLink, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from 'sonner';

interface DatabaseStatusPanelProps {
  className?: string;
}

interface TableStatus {
  exists: boolean;
  hasData: boolean;
  lastUpdate?: string;
  recordCount?: number;
  error?: string;
}

const DatabaseStatusPanel = ({ className }: DatabaseStatusPanelProps) => {
  const [parkingPricesStatus, setParkingPricesStatus] = useState<TableStatus>({ exists: false, hasData: false });
  const [loading, setLoading] = useState(true);

  const checkTableStatus = async () => {
    setLoading(true);
    
    try {
      // Verificar se a tabela precos_estacionamento existe e tem dados
      const { data, error } = await supabase
        .from('precos_estacionamento')
        .select('*')
        .order('atualizado_em', { ascending: false })
        .limit(5);
      
      if (error) {
        console.error('Erro ao verificar tabela precos_estacionamento:', error);
        
        if (error.code === 'PGRST116' || error.code === '42P01' || error.message?.includes('does not exist')) {
          setParkingPricesStatus({
            exists: false,
            hasData: false,
            error: 'Tabela não encontrada'
          });
        } else {
          setParkingPricesStatus({
            exists: false,
            hasData: false,
            error: error.message || 'Erro desconhecido'
          });
        }
      } else {
        setParkingPricesStatus({
          exists: true,
          hasData: data && data.length > 0,
          lastUpdate: data && data.length > 0 ? data[0].atualizado_em : undefined,
          recordCount: data ? data.length : 0,
          error: undefined
        });
      }
    } catch (error: any) {
      console.error('Erro ao verificar status do banco:', error);
      setParkingPricesStatus({
        exists: false,
        hasData: false,
        error: 'Erro de conexão'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkTableStatus();
  }, []);

  const handleRefresh = () => {
    toast.info('Atualizando status do banco de dados...');
    checkTableStatus();
  };

  const getStatusIcon = (status: TableStatus) => {
    if (loading) return <RefreshCw className="h-4 w-4 animate-spin" />;
    if (status.exists && status.hasData) return <CheckCircle className="h-4 w-4 text-green-600" />;
    if (status.exists && !status.hasData) return <AlertCircle className="h-4 w-4 text-yellow-600" />;
    return <XCircle className="h-4 w-4 text-red-600" />;
  };

  const getStatusText = (status: TableStatus) => {
    if (loading) return 'Verificando...';
    if (status.exists && status.hasData) return 'Funcionando';
    if (status.exists && !status.hasData) return 'Sem dados';
    return 'Não encontrada';
  };

  const getStatusColor = (status: TableStatus) => {
    if (loading) return 'bg-gray-100 text-gray-800';
    if (status.exists && status.hasData) return 'bg-green-100 text-green-800';
    if (status.exists && !status.hasData) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Status do Banco de Dados</span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Status da tabela precos_estacionamento */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center space-x-3">
              {getStatusIcon(parkingPricesStatus)}
              <div>
                <p className="font-medium">Tabela de Preços (precos_estacionamento)</p>
                <p className="text-sm text-gray-600">
                  {parkingPricesStatus.error || 'Armazena os preços do estacionamento'}
                </p>
              </div>
            </div>
            <Badge className={getStatusColor(parkingPricesStatus)}>
              {getStatusText(parkingPricesStatus)}
            </Badge>
          </div>

          {/* Informações adicionais */}
          {parkingPricesStatus.exists && parkingPricesStatus.hasData && (
            <div className="text-sm text-gray-600 space-y-1">
              <p>📊 Registros encontrados: {parkingPricesStatus.recordCount}</p>
              {parkingPricesStatus.lastUpdate && (
                <p>🕒 Última atualização: {new Date(parkingPricesStatus.lastUpdate).toLocaleString('pt-BR')}</p>
              )}
            </div>
          )}

          {/* Ações quando há problemas */}
          {(!parkingPricesStatus.exists || parkingPricesStatus.error) && (
            <div className="space-y-2">
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">
                  <strong>Ação necessária:</strong> A tabela precos_estacionamento precisa ser criada no banco de dados.
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open('https://supabase.com/dashboard/project/wblqhbhpxilmmjweehzg/sql', '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Abrir SQL Editor
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open('https://github.com/supabase/supabase/blob/master/examples/database/README.md', '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Documentação
                </Button>
              </div>
            </div>
          )}

          {/* Informações quando não há dados */}
          {parkingPricesStatus.exists && !parkingPricesStatus.hasData && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>Aviso:</strong> A tabela existe mas não possui dados. Os preços padrão serão usados.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default DatabaseStatusPanel; 