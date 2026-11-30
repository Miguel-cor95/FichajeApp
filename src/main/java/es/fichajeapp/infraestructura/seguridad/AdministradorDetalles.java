package es.fichajeapp.infraestructura.seguridad;

import java.time.ZoneId;
import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * El administrador que ha iniciado sesión. Lleva su empresa: todas las consultas del panel
 * la usan para filtrar (RN-11).
 */
public record AdministradorDetalles(long id, long empresaId, String empresa, ZoneId zona, String nombre, String usuario,
        String hashContrasena, boolean activo, boolean bloqueado) implements UserDetails {

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_ADMIN"));
    }

    @Override
    public String getPassword() {
        return hashContrasena;
    }

    @Override
    public String getUsername() {
        return usuario;
    }

    @Override
    public boolean isAccountNonLocked() {
        return !bloqueado;
    }

    @Override
    public boolean isEnabled() {
        return activo;
    }

    /** No se escribe el hash en ningún log. */
    @Override
    public String toString() {
        return "AdministradorDetalles[" + usuario + "]";
    }
}
