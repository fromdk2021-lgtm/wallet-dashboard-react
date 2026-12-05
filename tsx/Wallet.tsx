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

    const [adresPol, setAdresPol] = useState<string>('');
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
        setBalance('Баланс кошелька: —');
        setChain('Сеть кошелька: —');
        setConWallet('Подключить кошелек');
        setStatusCon({ text: 'Кошелек отключен', color: 'red' });
    }

    return(
        <div></div>
    );
}