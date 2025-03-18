import { useEffect, useState } from 'react';
import { testDatabaseConnection } from '@/utils/databaseTest';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle2, XCircle } from "lucide-react";

export function DatabaseConnectionTest() {
  const [testResults, setTestResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const runTest = async () => {
      try {
        const results = await testDatabaseConnection();
        setTestResults(results);
      } catch (error) {
        console.error('Erro ao executar teste:', error);
        setTestResults({ error });
      } finally {
        setLoading(false);
      }
    };

    runTest();
  }, []);

  if (loading) {
    return <div>Testando conexão com o banco de dados...</div>;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-4">Status da Conexão com o Banco de Dados</h2>
      
      {testResults?.blockedPeriodsStatus ? (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <AlertTitle>Conexão com Períodos Bloqueados: OK</AlertTitle>
          <AlertDescription>
            A tabela de períodos bloqueados está acessível.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="bg-red-50 border-red-200">
          <XCircle className="h-5 w-5 text-red-600" />
          <AlertTitle>Erro na Conexão com Períodos Bloqueados</AlertTitle>
          <AlertDescription>
            {testResults?.blockedPeriodsError?.message || 'Não foi possível acessar a tabela de períodos bloqueados.'}
          </AlertDescription>
        </Alert>
      )}

      {testResults?.parkingPricesStatus ? (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <AlertTitle>Conexão com Preços: OK</AlertTitle>
          <AlertDescription>
            A tabela de preços está acessível.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="bg-red-50 border-red-200">
          <XCircle className="h-5 w-5 text-red-600" />
          <AlertTitle>Erro na Conexão com Preços</AlertTitle>
          <AlertDescription>
            {testResults?.parkingPricesError?.message || 'Não foi possível acessar a tabela de preços.'}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
} 