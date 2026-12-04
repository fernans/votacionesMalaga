var port=80;
var wsport=81;


// HTML
var express = require("express");

var server = express();
server.use(express.static(__dirname+"/public"));

server.listen(port, function(){
   console.log("Server listening on port "+port); 
});


// web-sockets
var ws = require("nodejs-websocket");

var conexiones=[];
function getConexionByConn(conn) {
    var result=null;
    conexiones.forEach(function(c,index) {
            if (c.conn==conn) {
                result=c;
                return;
            }
        });
    return result;
}
function getConexionByUserId(id) {
    var result=null;
    conexiones.forEach(function(c,index) {
            if (c.id==id) {
                result=c;
                return;
            }
        });
    return result;
}
function getConexionByUserPos(pos) {
    var result=null;
    conexiones.forEach(function(c,index) {
            if (c.pos==pos) {
                result=c;
                return;
            }
        });
    return result;
}

var wsserver = ws.createServer(function (conn) {
    var conexion={conn:conn};
    conexiones.push(conexion);    
    conn.on("text", processConn);
    function processConn(str) {
        try{
            var request=JSON.parse(str);
            switch(request.command) {
				case "sync":
					console.log("Sync command");
					var ahora=new Date();
					var currentDate=span(ahora.getDate())+"-"+span(ahora.getMonth()+1)+"-"+span(ahora.getFullYear());
					var currentTime=span(ahora.getHours())+":"+span(ahora.getMinutes())+":"+span(ahora.getSeconds());
					var respuesta={command:request.command, result:{date:currentDate, time:currentTime}};
					conn.send(JSON.stringify(respuesta));
					console.log(respuesta);
					break;
                case "login":
                    var respuesta={command:request.command, result:false};
                    // usuario CUBENSIS hardcoded
                    if (request.id=="XXX-XXX-XXX (admin-dni)" && request.pin=="XXX-XXX-XXX (admin-pin-hash)") {
                        respuesta.result=true;
                        respuesta.tipo="admin";
                        respuesta.nombre="[CUBENSIS]";
                        respuesta.id=request.id;
                        conn.send(JSON.stringify(respuesta));
                        return;
                    }
                    // buscar en lista de usuarios
                    for (var i=0;i<usuarios.length;i++) {
                        if (usuarios[i].id==request.id && usuarios[i].pin==request.pin) {
                            // usuario valido
                            // buscar que no esté ya iniciada sesion suya
                            var c=getConexionByUserId(request.id);
                            if (c!=null) {
                                respuesta.error="El usuario ya ha iniciado sesion en otro puesto. ("+c.pos+")";
                                conn.send(JSON.stringify(respuesta));
                                return;
                            } else {
                                var c=getConexionByConn(conn);
                                //conexiones[conexiones.indexOf(c)].id=request.id;
                                c.id=request.id;
                                c.tipo=usuarios[i].tipo;
                                
                                respuesta.result=true;
                                respuesta.tipo=usuarios[i].tipo;
                                respuesta.nombre=usuarios[i].nombre;
                                respuesta.id=request.id;
                                conn.send(JSON.stringify(respuesta));
                                
                                // enviar información del estado actual
                                enviarEstado(conn);
                                
                                if (usuarios[i].tipo=="presidente" ||
                                    usuarios[i].tipo=="vicepresidente1" ||
                                    usuarios[i].tipo=="vicepresidente2"
                                   ) numPresidentes++;
                                return;
                            }
                        }
                    }
                    respuesta.error="DNI o PIN no valido";
                    conn.send(JSON.stringify(respuesta));
                    break;
                case "logout":
                    var c=getConexionByConn(conn);
                    if (c.tipo=="presidente" ||
                        c.tipo=="vicepresidente1" ||
                        c.tipo=="vicepresidente2") numPresidentes--;
                    c.id=null;
                    c.tipo=null;
                    if (numPresidentes<=0) {
                        // sin presidentes "conectados"... volver a modo "espera"
                        request.command="goto";
                        request.estado="espera";
                        processConn(JSON.stringify(request));
                    }
                    break;
                case "puestos":
                    // enviar resultados para representar el visor
                    var respuesta={command:request.command};
                    respuesta.pos=puestos;
                    conn.send(JSON.stringify(respuesta));
                    break;
                case "posIn":
                    var respuesta={command:request.command, result:false};
                    // buscar en lista de puestos
                    for (var i=0;i<puestos.length;i++) {
                        if (puestos[i].pos==request.pos) {
                            // puesto valido
                            // buscar que no esté ya en uso
                            var c=getConexionByUserPos(request.pos);
                            if (c!=null) {
                                respuesta.error="El puesto indicado ya está en uso.";
                                conn.send(JSON.stringify(respuesta));
                                return;
                            } else {
                                var c=getConexionByConn(conn);
                                c.pos=request.pos;
                                respuesta.puesto=puestos[i].pos;
                                respuesta.result=true;
                                conn.send(JSON.stringify(respuesta));
                                return;
                            }
                        }
                    }
                    respuesta.error="El puesto indicado no es valido.";
                    conn.send(JSON.stringify(respuesta));
                    break;
                case "posOut":
                    var c=getConexionByConn(conn);
                    c.pos=null;
                    break;
                case "goto":
                    estado=request.estado;
                    //console.log("Cambio de estado a: "+estado);
                    // transmitir el cambio de estado a todas las conexiones
                    conexiones.forEach(function(c,index) {
                        enviarEstado(c.conn);
                    });
                    if (estado=="votar") {
                        // vaciar ultimos votos realizados
                        ultimoVoto=[];                         
                        votosTotal=0;
                        votosSi=0;
                        votosNo=0;
                        votosAbs=0;
                        votosAus=0;
                        votosFecha=new Date();
                    }
                    if (estado=="fin") {
						if (votosTotal!=0) return; // alguien ya inició el evento "fin" y ya se contaron los votos
                        // determinar voto por ids (para contar los ausentes)
                        for (var i=0;i<usuarios.length;i++) {
                            u=usuarios[i];
                            if (u.tipo=="diputado" || u.tipo=="presidente" || u.tipo=="vicepresidente1" || u.tipo=="vicepresidente2") {
                                // solo cuento los que pueden votar (secretario & admin se ignoran)
                                // busco si está conectado
                                var ucon=getConexionByUserId(u.id);
                                if (ucon==null) {
                                    // usuario no conectado, cuenta como ausente
                                    votosAus++;
                                } else {
                                    // conectado
                                    // busco si tienen sentido de voto
                                    var uvoto=null;
                                    for (var j=0;j<ultimoVoto.length;j++) {
                                        var v=ultimoVoto[j];
                                        if (v.id==u.id) {
                                            uvoto=v.voto;
                                            // el usuario tiene voto
                                            votosTotal++;
                                            if (v.voto<0)
                                                votosNo++;
                                            else if (v.voto>0)
                                                votosSi++;
                                            else if (v.voto==0)
                                                votosAbs++;
                                        }
                                    }
                                    if (uvoto==null) {
                                        votosAbs++; // si no hay voto, es abstencion  
                                        votosTotal++;
                                        // lo añado (creo virtualmente el voto abstencion)
                                        // para que se muestre "gris" en el grafico
                                        var voto={id:ucon.id, pos:ucon.pos, voto:0};
                                        ultimoVoto.push(voto);
                                    }
                                }
                            }
                        }
                    }
                    if (estado=="visor") {
                        // se ha confirmado la ultima votacion... la guardo
                        var filename=span(votosFecha.getFullYear())+span(votosFecha.getMonth()+1)+span(votosFecha.getDate())+"_"+span(votosFecha.getHours())+span(votosFecha.getMinutes());
                        var stream = fs.createWriteStream("output/votacion_"+filename+".txt");
                        stream.once('open', function(fd) {
                            // indicar el voto de cada usuario (que puede votar)
                            for (var i=0;i<usuarios.length;i++) {
                                u=usuarios[i];
                                if (u.tipo=="diputado" || u.tipo=="presidente" || u.tipo=="vicepresidente1" || u.tipo=="vicepresidente2") {
                                    // solo cuento los que pueden votar (secretario & admin se ignoran)
                                    stream.write(u.id+"\t"+u.nombre+"\t"+u.tipo+"\t")
                                    // busco si tienen sentido de voto
                                    var uvoto=null;
                                    for (var j=0;j<ultimoVoto.length;j++) {
                                        var v=ultimoVoto[j];
                                        if (v.id==u.id) {
                                            uvoto=v.voto;   // tiene voto
                                            if (v.voto<0)
                                                stream.write("No");
                                            else if (v.voto>0)
                                                stream.write("Si");
                                            else if (v.voto==0)
                                                stream.write("Abstencion");
                                        }
                                    }
                                    // si no hay voto, es ausente
                                    if (uvoto==null) stream.write("Ausente");
                                    stream.write("\r\n");
                                }
                            }
                          stream.end();
                        });
                    }
                    break;
                case "estado":
                    enviarEstado(conn);
                    break;
                case "voto":
                    var c=getConexionByConn(conn);
                    // eliminar/reemplazar ultimo voto desde este puesto/id
                    for (var i=0;i<ultimoVoto.length;i++)
                        if (ultimoVoto[i].id==c.id) {
                            ultimoVoto.splice(i,1);
                            break;
                        }
                    // guardar nuevo sentido del voto
                    var voto={id:c.id, pos:c.pos, voto:request.voto};
                    ultimoVoto.push(voto);
                    //console.log("almacenado voto: "+voto.id+"="+voto.voto);
                    //console.log("total votos: "+ultimoVoto.length;)
                    break;
                case "resultados":
                    // enviar resultados para representar el visor
                    var respuesta={command:request.command};
                    // generales (total, si, no, abstencion, ausentes)
                    respuesta.total=votosTotal;
                    respuesta.si=votosSi;
                    respuesta.no=votosNo;
                    respuesta.abs=votosAbs;
                    respuesta.aus=votosAus;
                    respuesta.votos=ultimoVoto;
                    respuesta.pos=puestos;
                    conn.send(JSON.stringify(respuesta));
                    break;
                    
                    // ------------- ADMIN ----------------
                case "usuarios":
                    var respuesta={command:request.command, usuarios:usuarios};
                    conn.send(JSON.stringify(respuesta));
                    break;
                    
                case "admin":
                    if (request.action) {
                        if (request.action=="delete") {
                            var target=request.user;
                            // buscar usuario
                            for (var u=0;u<usuarios.length;u++) {
                                var us=usuarios[u];
                                if (us.id==target.id && us.nombre==target.nombre && us.tipo==target.tipo) {
                                    // eliminar
                                    usuarios.splice(u,1);
                                    guardarUsuarios();
                                }
                            }
                        }
                        if (request.action=="update") {
                            var target=request.user;
                            // buscar usuario
                            for (var u=0;u<usuarios.length;u++) {
                                var us=usuarios[u];
                                if (us.id==target.id) {
                                    // sustituir valores
                                    usuarios[u]=target;
                                    guardarUsuarios();
                                    conn.send(JSON.stringify({command:request.command, result:true}));
                                    return;
                                }
                            }
                            // usuario no encontrado
                            conn.send(JSON.stringify({command:request.command, result:false, error:"El usuario a actualizar fué eliminado."}));
                        }
                        if (request.action=="new") {
                            var target=request.user;
                            // buscar usuario
                            for (var u=0;u<usuarios.length;u++) {
                                var us=usuarios[u];
                                if (us.id==target.id) {
                                    // avisar de que ya existe
                                    conn.send(JSON.stringify({command:request.command, result:false, error:"Ya existe un usuario con el mismo Id."}));
                                    return;
                                }
                            }
                            // agregar nuevo usuario
                            usuarios.push(target);
                            guardarUsuarios();
                            // enviar OK
                            conn.send(JSON.stringify({command:request.command, result:true}));
                        }
                    }
                    break;
                    
                default:
                    break;
            }
        }catch(e){
            console.log("parse error: "+e);
        };
    };
    conn.on("close",function(code,reason) {
        processConn(JSON.stringify({command:"logout"}));
        var c=getConexionByConn(conn);
        conexiones.splice(conexiones.indexOf(c),1);
        // borrar posible voto "colgado"
        for (var i=0;i<ultimoVoto.length;i++)
            if (ultimoVoto[i].id==c.id) {
                ultimoVoto.splice(i,1);
                break;
            }
    });
    conn.on("error",function(){
        
    });
}).listen(wsport,function(){
    console.log("WebSocket listening on port "+wsport); 
});


// cargar usuarios
console.log("leyendo usuarios.json...");
var usuarios=[];
var numPresidentes=0;
var fs=require("fs")
usuarios=JSON.parse(fs.readFileSync("usuarios.json").toString());

console.log("Activos "+usuarios.length+" usuarios.");

// cargar puestos disponibles
console.log("leyendo puestos.json...");
var puestos=[];
puestos=JSON.parse(fs.readFileSync("puestos.json").toString());

var estado="espera";    // estado inicial (esperando inicio de votacion)

// almacena la ultima votacion  (pos,id,voto=-1,0,1)
var ultimoVoto=[];
var votosTotal=0;
var votosSi=0;
var votosNo=0;
var votosAbs=0;
var votosAus=0;
var votosFecha=null;

// -------------------------- ADMIN -----------------
function guardarUsuarios() {
    fs.writeFile("usuarios.json",JSON.stringify(usuarios,4));
}

// definir utilidades
function enviarEstado(conn) {
    // enviar información del estado actual
    var respuesta={command:"goto", estado:estado};
    conn.send(JSON.stringify(respuesta));
}

function span(valor, digitos) {
    valor=""+valor; // se convierte a string
    if (digitos==undefined) digitos=2;
    while (valor.length<digitos) valor="0"+valor;
    return valor;
}