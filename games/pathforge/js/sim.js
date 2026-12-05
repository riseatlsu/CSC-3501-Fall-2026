// Single-cycle x86-style datapath simulator driven purely by the player's control signals.
// The first operand is also the destination, so there is no RegDst. Flags (ZF) are a separate state bit.
function sim(L,s){
 const R=L.regs.slice(),M={...L.mem},f=L.f;
 const ra=f.base??f.dst??f.a, rb=f.src??f.b;                 // registers feeding the ALU
 const A=ra!=null?R[ra]:0, B=rb!=null?R[rb]:0, disp=f.disp||0;
 const b=s.ALUSrc?disp:B;                                    // ALUSrc mux: register or displacement/immediate
 const res=s.ALUOp===0?A+b:A-b;                              // ALUOp: 0 add, 1 subtract
 let zf=L.zf||0; if(s.FlagsWrite)zf=res===0?1:0;             // FlagsWrite updates ZF
 const md=s.MemRead?(M[res]??0):0;                           // undriven bus reads 0
 if(s.MemWrite)M[res]=f.src!=null?R[f.src]:0;
 const wb=s.MemtoReg?md:res, wr=f.wr??0;                     // MemtoReg mux
 if(s.RegWrite)R[wr]=wb;
 const taken=!!(s.Branch&&zf), pc=L.pc+f.len+(taken?(f.rel||0):0);  // je: jump when Branch AND ZF
 return{R,M,pc,wr,res,zero:zf,md,wb,taken,A,B,b,an:ra!=null?REGN[ra]:'',bn:rb!=null?REGN[rb]:''};
}
