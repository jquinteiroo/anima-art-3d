// Reacquiring the same marker must not restart its pending download.
export class ModelRequest {
  constructor(){this.generation=0;this.pending=null;this.disposed=false;}
  request(id,load,onReady,onError=()=>{}){
    if(this.disposed)return Promise.resolve();
    if(this.pending?.id===id)return this.pending.promise;
    const generation=++this.generation;
    const pending={id,promise:null};this.pending=pending;
    pending.promise=Promise.resolve().then(load).then(art=>{
      if(this.disposed||generation!==this.generation){art.dispose();return;}
      try{onReady(art);}catch(error){art.dispose();throw error;}
    }).catch(error=>{if(!this.disposed&&generation===this.generation)onError(error);}).finally(()=>{if(this.pending===pending)this.pending=null;});
    return pending.promise;
  }
  dispose(){this.disposed=true;this.generation++;this.pending=null;}
}
