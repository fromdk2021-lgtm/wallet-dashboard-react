import React, { useState, useEffect } from 'react';

const NETWORK_NAMES: Record<number, string> = {
    1: 'Ethereum Mainnet',
    11155111: 'Sepolia Testnet',
    56: 'BNB Smart Chain',
    137: 'Polygon Mainnet',
    42161: 'Arbitrum One',
    10: 'OP Mainnet (Optimism)',
    8453: 'Base',
    43114: 'Avalanche C-Chain',
};

function formatEther(weiHex: string, decimals: number = 4): string {
    // Конвертируем hex-строку (например, "0x1bc16d674ec80000") в BigInt
    const wei = BigInt(weiHex);
    const divisor = 10n ** 18n; // 1 ETH = 10^18 Wei

    const whole = wei / divisor; // Целая часть ETH
    const remainder = wei % divisor; // Остаток в Wei

    if (decimals === 0 || remainder === 0n) {
        return whole.toString();
    }

    // Дополняем остаток нулями слева до 18 знаков и обрезаем до нужного кол-ва знаков после запятой
    const fraction = remainder
        .toString()
        .padStart(18, '0')
        .slice(0, decimals)
        .replace(/0+$/, ''); // Убираем лишние нули на конце (опционально)

    return fraction ? `${whole}.${fraction}` : whole.toString();
}

type HexString = `0x${string}`;

function ethToHexWei(ethAmount: string | number): HexString {
    const normalized = String(ethAmount).trim();
    
    if (!/^\d+(\.\d+)?$/.test(normalized)) {
      throw new Error('Некорректный формат суммы');
    }
  
    const [integerPart, fractionalPart = ''] = normalized.split('.');
    const paddedFraction = fractionalPart.padEnd(18, '0').slice(0, 18);
    const weiBigInt = BigInt(integerPart + paddedFraction);
  
    return `0x${weiBigInt.toString(16)}`;
}

async function waitForTransaction(txHash: string): Promise<void> {
    const provider = window.ethereum;
    if (!provider) return;

    while (true) {
        const receipt = await provider.request({
            method: 'eth_getTransactionReceipt',
            params: [txHash],
        });

        if (receipt !== null) {
            return;
        }

        await new Promise((resolve) => setTimeout(resolve, 2000));
    }
}


export default function Wallet(){
    const [account, setAccount] = useState<string | null>(null);
    const [balance, setBalance] = useState<string>('—');
    const [chain, setChain] = useState<string>('—');

    const [conWallet, setConWallet] = useState<string>('Подключить кошелек');
    const [isConnecting, setIsConnect] = useState(false);
    const [statusCon, setStatusCon] = useState({ text: '', color: 'black' });

    const [adresOfSender, setAdresOfSender] = useState<string>('');
    const [sumPer, setSumPer] = useState<string>('');
    const [isSent, setIsSent] = useState(false);
    const [sendBtnText, setSendBtnText] = useState<string>('Отправить');
    const [statusForm, setStatusForm] = useState({ text: '', color: 'black' });

    async function updateWalletUI(account: string) {
        const provider = window.ethereum;
        if (!provider) return;
    
        try {
            const balanceHex = (await provider.request({
                method: 'eth_getBalance',
                params: [account, 'latest'],
            })) as string;
            const bal = formatEther(balanceHex, 4);
            
            const chainIdHex = (await provider.request({
                method: 'eth_chainId',
            })) as string;
            const chainId = parseInt(chainIdHex, 16);
            const nameofChain = NETWORK_NAMES[chainId] ?? `Неизвестная сеть (${chainId})`;
    
            setAccount(account);
            setBalance(bal);
            setChain(nameofChain);
        } catch (error) {
            console.error('Ошибка при обновлении данных аккаунта:', error);
        }
    }

    function resetWalletUI() {
        setAccount(null)
        setBalance('—');
        setChain('—');
        setConWallet('Подключить кошелек');
        setStatusCon({ text: 'Кошелек отключен', color: 'red' });
    }

    async function handleWallet() {
        if (!window.ethereum || !window.ethereum.isMetaMask) {
            setStatusCon({ text: 'Установите MetaMask', color: 'red' });
            return;
        }
    
        try {

            setIsConnect(true);
            setConWallet('Подключение...');
    
            const accounts = (await window.ethereum.request({
                method: 'eth_requestAccounts',
            })) as string[];
    
            if (accounts.length > 0) {
                await updateWalletUI(accounts[0]);
                setConWallet('Подключить кошелек');
                setStatusCon({ text: 'Кошелек подключен', color: 'green' });
            }
        } catch (error: any) {
            if (error.code === 4001) {
                setStatusCon({ text: 'Вы отклонили подключение кошелька', color: 'red' });
            }else if (error.code === -32002) {
                setStatusCon({ text: 'Запрос уже ожидает подтверждения. Откройте расширение кошелька', color: 'red' });
            }else if (error.code === 4902) {
                setStatusCon({ text: 'Эта сеть не добавлена в ваш кошелек', color: 'red' });
            }else {
                setStatusCon({ text: 'Произошла ошибка', color: 'red' });
            }
            setConWallet('Подключить кошелек');
        } finally {
            setIsConnect(false);
        }
    }

    async function handleSend(event: React.FormEvent){
        event.preventDefault();
        if (!window.ethereum) return;
        if(!adresOfSender.trim() || !sumPer.trim()){
            setStatusForm({ text: 'Заполните адрес и сумму', color: 'red' });
            return;
        }
    
        try {

            setIsSent(true);
            setSendBtnText('Подтвердите в кошельке...');
    
            const accounts = (await window.ethereum.request({
                method: 'eth_requestAccounts',
            })) as string[];
            const sender = accounts[0];
    
            const valueHex: HexString = ethToHexWei(sumPer.trim());
    
            const transactionParameters = {
                from: sender,
                to: adresOfSender.trim(),
                value: valueHex,
            };
    
            const txHash = (await window.ethereum.request({
                method: 'eth_sendTransaction',
                params: [transactionParameters],
            })) as string;
    
            setSendBtnText('Ожидание в сети...');

            setStatusForm({ text: 'Транзакция в обработке...', color: 'orange' });
    
            await waitForTransaction(txHash);
    
            await updateWalletUI(sender);
    
            setStatusForm({ text: 'Перевод выполнен', color: 'green' });

        } catch (error: any) {
            if(error?.code === 4001){
                setStatusForm({ text: 'Транзакция отклонена', color: 'red' });
            }else{
                setStatusForm({ text: 'Ошибка отправки', color: 'red' });
            }
        } finally {
            setIsSent(false);
            setSendBtnText('Отправить');

        }
    }

    useEffect(() => {
        const provider = window.ethereum;
        if (!provider) return;
    
        const handleAccountsChanged = async (accounts: string[]) => {
            if (accounts.length === 0) {
                console.log('Кошелек отключен пользователем');
                resetWalletUI();
            } else {
                console.log('Аккаунт изменен на:', accounts[0]);
                await updateWalletUI(accounts[0]);
            }
        };
    
        const handleChainChanged = async (newChainIdHex: string) => {
            if (account) {
                await updateWalletUI(account);
            }
        };
    
        provider.on('accountsChanged', handleAccountsChanged);
        provider.on('chainChanged', handleChainChanged);
        return () => {
            provider.removeListener?.('accountsChanged', handleAccountsChanged);
            provider.removeListener?.('chainChanged', handleChainChanged);
        };
    }, [account]);


    return(
        <div>
            <div>
                <div>
                    <p>Адресс кашелька: {account ? `${account.slice(0, 7)}...${account.slice(-5)}` : 'не подключен'}</p>
                    <p>Баланс: {balance}</p>
                    <p>Сеть: {chain}</p>
                </div>
                <button onClick={handleWallet} disabled={isConnecting}>{conWallet}</button>
                <p style={{ color: statusCon.color }}>{statusCon.text}</p>
            </div>

            <div>
                <form onSubmit={handleSend}>
                    <input 
                    type="text" 
                    value={adresOfSender}
                    onChange={(e) => setSumPer(e.target.value)}
                    placeholder="Введите адрес получателя"
                    />

                    <input 
                    type="text" 
                    value={sumPer}
                    onChange={(e) => setAdresOfSender(e.target.value)}
                    placeholder="Введите сумму перевода"
                    />
                    <button type="submit" disabled={isSent}>{sendBtnText}</button>
                    <p style={{ color: statusForm.color }}>{statusForm.text}</p>
                </form>
            </div>
        </div>
    );
}