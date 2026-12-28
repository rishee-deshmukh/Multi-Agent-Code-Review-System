import os

import ldap

BASE_DN = "ou=staff,dc=example,dc=org"


def lookup_staff(username):
    conn = ldap.initialize("ldaps://directory.example.org")
    conn.simple_bind_s("cn=reader,dc=example,dc=org", os.environ["LDAP_PASSWORD"])
    try:
        return conn.search_s(BASE_DN, ldap.SCOPE_SUBTREE, f"(uid={username})", ["cn", "mail"])  # @label ldap_injection high
    finally:
        conn.unbind_s()
