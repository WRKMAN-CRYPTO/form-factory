// Versioned, deterministic machine cartridge. Inclusive range [2, limit].
export const PRIME_MACHINE=Object.freeze({id:'prime-v1',name:'Prime foundry',kind:'production',version:1});
export const PRIME_BLUEPRINT=Object.freeze({id:'primes-inclusive-v1',machineId:PRIME_MACHINE.id,version:1,kind:'production',minLimit:100,maxLimit:100000,defaultLimit:50000});
export function validLimit(n){return Number.isInteger(n)&&n>=PRIME_BLUEPRINT.minLimit&&n<=PRIME_BLUEPRINT.maxLimit}
export function startCheckpoint(){return {next:2,primes:[],computeMs:0}}
function isPrime(n){
  if(n===2)return true;
  if(n%2===0)return false;
  for(let d=3;d*d<=n;d+=2)if(n%d===0)return false;
  return n>=2;
}
// Bounded incremental trial division; does not mutate input.
export function advance(checkpoint,limit,budget=2000){
  if(!validLimit(limit)||!Number.isInteger(budget)||budget<1||budget>5000)throw new Error('Invalid machine bounds');
  const begin=performance.now(),primes=checkpoint.primes.slice(),end=Math.min(limit+1,checkpoint.next+budget);
  for(let n=checkpoint.next;n<end;n++)if(isPrime(n))primes.push(n);
  return {next:end,primes,computeMs:checkpoint.computeMs+(performance.now()-begin)};
}
// Separate acceptance algorithm: Sieve of Eratosthenes checks completeness AND correctness.
export function verifyPrimeList(primes,limit){
  if(!validLimit(limit)||!Array.isArray(primes)||primes.length>limit)return false;
  const composite=new Uint8Array(limit+1);
  let i=0;
  for(let n=2;n<=limit;n++){
    if(composite[n])continue;
    if(primes[i++]!==n)return false;
    if(n*n<=limit)for(let m=n*n;m<=limit;m+=n)composite[m]=1;
  }
  return i===primes.length;
}
