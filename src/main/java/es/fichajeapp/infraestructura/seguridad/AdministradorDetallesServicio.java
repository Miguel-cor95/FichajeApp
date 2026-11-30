package es.fichajeapp.infraestructura.seguridad;

import java.time.Clock;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import es.fichajeapp.infraestructura.persistencia.AdministradorEntidad;
import es.fichajeapp.infraestructura.persistencia.AdministradorRepositorio;
import es.fichajeapp.infraestructura.persistencia.EmpresaEntidad;
import es.fichajeapp.infraestructura.persistencia.EmpresaRepositorio;

/** Carga el administrador para el inicio de sesión (RF-09). */
@Service
public class AdministradorDetallesServicio implements UserDetailsService {

    private final AdministradorRepositorio administradores;
    private final EmpresaRepositorio empresas;
    private final Clock reloj;

    public AdministradorDetallesServicio(AdministradorRepositorio administradores, EmpresaRepositorio empresas,
            Clock reloj) {
        this.administradores = administradores;
        this.empresas = empresas;
        this.reloj = reloj;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String usuario) {
        AdministradorEntidad admin = administradores.findByUsuario(usuario)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario o contraseña incorrectos"));
        boolean bloqueado = admin.getBloqueadoHasta() != null && reloj.instant().isBefore(admin.getBloqueadoHasta());
        EmpresaEntidad empresa = empresas.findById(admin.getEmpresaId()).orElseThrow();
        return new AdministradorDetalles(admin.getId(), admin.getEmpresaId(), empresa.getNombre(),
                empresa.getZonaHoraria(), admin.getNombre(),
                admin.getUsuario(), admin.getHashContrasena(), admin.isActivo(), bloqueado);
    }
}
