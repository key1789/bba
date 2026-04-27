describe('Login smoke', () => {
  it('shows login form', () => {
    cy.visit('/login');
    cy.contains('BBA HR v2').should('be.visible');
    cy.contains('Masuk Dashboard').should('be.visible');
  });
});
