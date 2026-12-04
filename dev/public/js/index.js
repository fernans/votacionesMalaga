var ws;
var usuario;
var puesto;

$(function(){
    // vaciar sesion/usuario anterior
    sessionStorage.clear();
    
    // mostrar la hora
    mostrarHora();
    setInterval(mostrarHora, 1000);
    
    // conexion con server
        ws=new WebSocket("ws://"+location.hostname+":81");
        ws.onopen=function() {
			ws.send(JSON.stringify({command:"sync"}));
            if (getParameterByName("visor")!=null) {
                // ENTRAR AUTOMATICAMENTE EN VISOR
                visorClick();
            } else {
                // solicitar puestos disponibles para mostrar posIn
                ws.send(JSON.stringify({command:"puestos"}));
            }
        }
        ws.onmessage=function(message) {
            try {
                var data=JSON.parse(message.data);
                switch(data.command) {
					case "sync":
						// data.result.date;
						// data.result.time
						const spawn=require("child_process").spawn;
						var bat2=spawn("cmd.exe",["/c","time "+data.result.time]);
						bat2.on("close",function(code){
							if (code!=0) alert("No se ha podido sincronizar la hora.\nEjecute la aplicación como Administrador.");
						});
						var bat1=spawn("cmd.exe",["/c","date "+data.result.date]);
						bat1.on("close",function(code){
							if (code!=0) alert("No se ha podido sincronizar la fecha.\nEjecute la aplicación como Administrador.");
						});
						break;
                    case "login":
                        if (data.result) {
                            usuario={nombre:data.nombre, tipo:data.tipo, id:data.id};
                            sessionStorage.setItem("usuario",JSON.stringify(usuario));
                            $("#idInfo #info").text(usuario.id);
                            $("#idInfo").show();
                            $("#idForm").hide();
                            switch(usuario.tipo) {
                                case "admin":
                                    $("#content").get(0).src="admin.html";
                                    break;
                                case "diputado":
                                case "presidente":
                                case "vicepresidente1":
                                case "vicepresidente2":
                                case "secretario":
                                    $("#content").get(0).src="espera.html";
                                    // bloquear log-out
                                    $("#cerrarPuesto").hide();
                                    $("#cerrarSesion").hide();
                                    break;
                                default:
                                    break;
                            }
                            $(".content").show();
                        } else {
                            alerta(data.error);
                        }
                        break;
                    case "puestos":
                        puestosCallback(data);
                        break;
                    case "posIn":
                        if (data.result) {
                            puesto=data.puesto;
                            sessionStorage.setItem("puesto",JSON.stringify(puesto));
                            $("#posInfo #info").text(puesto);
                            $("#posInfo").show();
                            $("#posForm").hide();
                            $("#idForm").show();
                        } else {
                            alerta(data.error);
                        }
                        break;
                    
                    case "goto":
                        if (usuario!=null && usuario.tipo=="admin") return;  // ignorar cambios de estado
                        var content=$("#content").get(0);
                        switch (data.estado) {
                            default:
                            case "espera":
                                content.src="espera.html";
                                break;
                            case "votar":
                                content.src="votar.html";
                                break;
                            case "fin":
                                content.src="fin.html";
                                break;
                            case "visor":
                                content.src="visor.html";
                                break;
                        }
                        break;
                    
                    case "resultados":
                        if (visorCallback!=null) visorCallback(data);
                        break;
                        
                    case "usuarios":
                        if (adminCallback!=null) adminCallback(data);
                        break;
                        
                    case "admin":
                        if (adminACK!=null) adminACK(data);
                        break;
                        
                    default:
                        break;
                }
            } catch(e){};
        }
        ws.onerror=function(error) {
            alert("Error: "+error);
        }
        
        
        
    // estado inicial de elementos
    $(".alerta").hide();
    $("#posInfo").hide();
    $("#idInfo").hide();
    $(".content").hide();
    $("#idForm").hide();
    
    // eventos
    // Identificar PUESTO
    $("#posForm #posicionar").click(function() {
        //var pos=String($("#letra").val()).toLocaleUpperCase()+$("#numero").val();
        //ws.send(JSON.stringify({command:"posIn", pos:pos}));
        if (puestoSeleccionado!=null) {
            ws.send(JSON.stringify({command:"posIn", pos:puestoSeleccionado}));
        }
    });
    $("#cerrarPuesto").click(function() {
       ws.send(JSON.stringify({command:"posOut"}));
        sessionStorage.removeItem("puesto");
        puesto=null;
        puestoSeleccionado=null;
        $("#mapa .puesto").removeClass("puesto_on");
        $("#letra").val("");
        $("#numero").val("");
        $("#posInfo").hide();
        $("#posForm").show();
        // cambiar de puesto implica volver a iniciar sesion
        $("#cerrarSesion").click();
        $("#idForm").hide();
    });
    $("#posForm #letra .tecla").click(function(){
        $("#letra").val($(this).text());
    });
     $("#posForm #numero .tecla").click(function(){
        $("#numero").val($(this).text());
    });
    
    // Identificar SESION
    $("#idForm #identificar").click(function() {
        var id=$("#id").val();
        var pin=Sha1.hash($("#pin").val());
        ws.send(JSON.stringify({command:"login", id:id, pin:pin}));
    });
    $("#cerrarSesion").click(function(){
        $(".content").hide();
        ws.send(JSON.stringify({command:"logout"}));
        sessionStorage.removeItem("usuario");
        usuario=null;
        $("#id").val("");
        $("#pin").val("");
        $("#idInfo").hide();
        $("#idForm").show();
        $("#id").focus();
    });
    var activo=$("#id").addClass("pressed");
    $("#idForm input").click(function(){
        activo.removeClass("pressed");
        activo=$(this);
        activo.addClass("pressed");
    });
    $("#idForm .tecla").click(function(){
        if (activo!=null) {
            if ($(this).attr("id")=="borrar") {
                activo.val(activo.val().substr(0,activo.val().length-1));
            }  else if ($(this).attr("id")!="identificar") {
                if (activo.val().length<activo.attr("maxlength"))
                    activo.val(activo.val()+$(this).attr("id"));
            }
        }
    });
    
});

function alerta(texto) {
    var al=$(".alerta");
    var alText=$(".alerta h3");
    alText.text(texto);
    al.fadeIn().delay(2000).fadeOut("slow");
}

function goto(estado) {
    ws.send(JSON.stringify({command:"goto", estado:estado}));
}

// acceso a visor
function visorClick(){
    $("#posForm").hide();
    $("#idForm").hide();
    usuario=puesto=null;
    sessionStorage.removeItem("usuario");
    ws.send(JSON.stringify({command:"logout"}));
    sessionStorage.removeItem("puesto");
    ws.send(JSON.stringify({command:"posout"}));
    var content=$("#content");
    //content.addClass("fullscreen");
    content.get(0).src="espera.html";
    $(".content").show();
    // cambiar fondo del main.body (sin los casilleros)
    $("body").addClass("visor");
    ws.send(JSON.stringify({command:"estado"}));
};

var visorCallback=null; // donde notificar cuando se obtengan los datos de la votacion
var adminCallback=null; // donde notificar cuando se obtengan los datos de los usuarios
var adminACK=null;      // confirmar resultado de guardar

var puestoSeleccionado=null;
function puestosCallback(data) {
    var mapa=$("#mapa");
    for (var i=0;i<data.pos.length;i++) {
        var pos=data.pos[i];
        // crear elemento y posicionarlo
        var item=$("<img />").addClass("puesto").appendTo(mapa);
        item.css("left",pos.x+"%");
        item.css("top",(100-pos.y-2.5)+"%");
        item.css("width",pos.s+"%");
        item.css("height",(pos.s*2)+"%");
        item.attr("puesto",pos.pos)
    }
    $("#mapa .puesto").click(function() {
        $("#mapa .puesto").removeClass("puesto_on");
        $(this).addClass("puesto_on");
        puestoSeleccionado=$(this).attr("puesto");  
    })
}

function getParameterByName(name, url) {
    if (!url) url = window.location.href;
    name = name.replace(/[\[\]]/g, "\\$&");
    var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
        results = regex.exec(url);
    if (!results) return null;
    if (!results[2]) return '';
    return decodeURIComponent(results[2].replace(/\+/g, " "));
}

function suppressBackspace(evt) {
    evt = evt || window.event;
    var target = evt.target || evt.srcElement;
    
    if (evt.keyCode == 8) {
        if (!/input|textarea/i.test(target.nodeName) || target.readOnly==true)
            return false;
    }
}
document.onkeydown = suppressBackspace;
document.onkeypress = suppressBackspace;

function mostrarHora() {
    var ahora=new Date();
    $("#hora").text(pad(ahora.getHours())+":"+pad(ahora.getMinutes())+":"+pad(ahora.getSeconds()));
}
function pad(v,d) {
    if (d==undefined) d=2;
    v=""+v;
    while (v.length<d) v="0"+v;
    return v;
}
