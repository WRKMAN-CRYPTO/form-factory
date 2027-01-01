// Boolean signals with explicit source, destination and fail-safe state.
export function channel({source,destination,failSafe=false}){
 let connected=true,value=failSafe,sequence=0;
 return {source,destination,get connected(){return connected},set connected(v){connected=!!v;if(!connected)value=failSafe},publish(v){if(connected){value=!!v;sequence++}},read(){return connected?value:failSafe},get sequence(){return sequence}};
}
export function sensor(read,threshold){return {sample(){return read()<threshold}}}
export function actuator(read,apply){return {update(){apply(!!read())}}}
