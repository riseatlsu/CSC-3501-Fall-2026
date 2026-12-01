// Single-cycle datapath simulator driven purely by the player's control signals.
function sim(L,s){
 const R=L.regs.slice(),M={...L.mem},f=L.f,imm=f.imm||0;
 const A=R[f.rs],B=R[f.rt];
 const wr=s.RegDst?(f.rd??f.rt):f.rt;          // RegDst mux
 const b=s.ALUSrc?imm:B;                          // ALUSrc mux (sign-extended immediate)
 const op=s.ALUOp===0?'add':s.ALUOp===1?'sub':s.ALUOp===2?(f.funct||null):null; // I-type has no funct → undefined
 const res=op==='add'?A+b:op==='sub'?A-b:0, zero=res===0;
 const md=s.MemRead?(M[res]??0):0;               // undriven bus reads 0
 if(s.MemWrite)M[res]=B;
 const wb=s.MemtoReg?md:res;                      // MemtoReg mux
 if(s.RegWrite&&wr!==0)R[wr]=wb;
 const taken=!!(s.Branch&&zero);                  // PCSrc = Branch AND Zero
 const pc=taken?L.pc+4+imm*4:L.pc+4;
 return{R,M,pc,wr,res,zero,md,wb,taken,A,B,b,op};
}
